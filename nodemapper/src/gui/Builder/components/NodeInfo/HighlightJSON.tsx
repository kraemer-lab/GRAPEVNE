import React from 'react';

import { builderUpdateNodeInfoKey } from 'redux/actions';
import { useAppDispatch, useAppSelector } from 'redux/store/hooks';
import { getNodeById } from './../Flow';
import {
  EditBoxBoolean,
  EditBoxFile,
  EditBoxFolder,
  EditBoxList,
  EditBoxSelect,
  EditBoxText,
} from './EditBox';
import WorkflowParamBinding from './WorkflowParamBinding';

import { Typography } from '@mui/material';
import { TreeItem } from '@mui/x-tree-view/TreeItem';
import type {} from '@mui/x-tree-view/themeAugmentation';

import Box from '@mui/material/Box';

const TypoKey = (props) => <Typography variant="key" {...props} />;

interface JsonSchema {
  type?: string;
  properties?: Record<string, JsonSchema>;
  required?: string[];
  enum?: unknown[];
  [key: string]: unknown;
}

const schemaField = (
  schema: JsonSchema | undefined,
  keylist: string[],
  key: string,
): JsonSchema | undefined => {
  let current = schema;
  for (const part of keylist) {
    current = current?.properties?.[part];
  }
  return current?.properties?.[key];
};

const schemaRequired = (
  schema: JsonSchema | undefined,
  keylist: string[],
  key: string,
): boolean => {
  let current = schema;
  for (const part of keylist) {
    current = current?.properties?.[part];
  }
  return Array.isArray(current?.required) && current.required?.includes(key) === true;
};

const protectedNames = [
  'ports',
  'namespace',
  'snakefile',
  'docstring',
];
const simple_types = ['string', 'number', 'boolean'];

export const lookupKey = (json, keylist: string[], key: string) => {
  // If key is the empty string, return the last key in the keylist
  if (key === '') {
    key = keylist[keylist.length - 1];
    keylist = keylist.slice(0, keylist.length - 1);
  }
  for (let i = 0; i < keylist.length; i++) {
    if (json[keylist[i]] === undefined) return undefined;
    json = json[keylist[i]];
  }
  if (json[key] === undefined) return undefined;
  return json[key];
};

export const checkParameter_IsModuleRoot = (value) => {
  // Parameter is a module root if it contains a 'snakefile' field
  if (value === undefined) return false;
  if (Object.keys(value).includes('snakefile')) return true;
  return false;
};

export const checkParameter_IsInModuleConfigLayer = (node, keylist) => {
  // Is the parameters parent a module root?
  if (node === undefined || node === null) return false;
  let jsonObj = JSON.parse(JSON.stringify(node))['data']['config']['config']['config'];
  for (let i = 0; i < keylist.length; i++) {
    jsonObj = jsonObj[keylist[i]];
    if (jsonObj === undefined) return false;
  }
  if (checkParameter_IsModuleRoot(jsonObj)) return true;
  return false;
};

export const checkParameter_IsInModuleConfig = (node, keylist) => {
  // Is the parameters grandparent a module config layer?
  if (node === undefined || node === null) return false;
  let jsonObj = JSON.parse(JSON.stringify(node))['data']['config']['config']['config'];
  for (let i = 0; i < keylist.length - 1; i++) {
    jsonObj = jsonObj[keylist[i]];
    if (jsonObj === undefined) return false;
  }
  if (checkParameter_IsModuleRoot(jsonObj)) return true;
  return false;
};

let nodecount = 0;

interface IHighlightJSONProps {
  keylist: string[];
  json: string;
  nodeid: string;
  readOnly?: boolean;
}

// Recursive function to render the JSON tree
export const HighlightJSON = ({
  keylist,
  json,
  nodeid,
  readOnly = false,
}: IHighlightJSONProps) => {
  const nodes = useAppSelector((state) => state.builder.nodes);
  const display_module_settings = useAppSelector((state) => state.settings.display_module_settings);
  const hide_params_in_module_info = useAppSelector(
    (state) => state.settings.hide_params_in_module_info,
  );
  const workflow_parameters = useAppSelector((state) => state.builder.workflow_parameters);
  const dispatch = useAppDispatch();
  // Isolate current branch in the json tree (indexed by keylist)
  let jsonObj = json;
  for (let i = 0; i < keylist.length; i++) {
    jsonObj = jsonObj[keylist[i]];
  }
  // Map the JSON sub-fields to a list of rendered elements
  const node = getNodeById(nodeid, nodes);
  const paramsSchema = node?.data?.config?.params_schema as JsonSchema | undefined;
  const fieldlist = Object.keys(jsonObj).map((key) => {
    let value = jsonObj[key];
    let valueType: string = typeof value;
    let isSimpleValue = simple_types.includes(valueType) || !value;
    if (isSimpleValue && valueType === 'object') {
      valueType = 'null' as undefined;
    }
    // If the value is an array of simple types, treat it as an (editable) list
    if (Array.isArray(value) && value.map((v) => typeof v).every((v) => simple_types.includes(v))) {
      valueType = 'list';
    }
    let isProtectedValue = false;
    if (isSimpleValue) {
      isProtectedValue = protectedNames.includes(key);
    }
    if (isProtectedValue && valueType === 'null') {
      value = '(null)';
      valueType = null;
    }
    const isHiddenValue =
      !display_module_settings && (protectedNames.includes(key) || key.startsWith(':'));
    if (isHiddenValue) {
      return <Box key={key}></Box>;
    }

    // Check whether parameter has a corresponding metadata entry
    const metadata = lookupKey(json, keylist, ':' + key);
    const fieldSchema = schemaField(paramsSchema, keylist, key);
    const valueOptions = [];
    let isParameterConnected = false;
    let parameterValue = '(link)';
    const workflowParam =
      metadata !== undefined && typeof metadata['param'] === 'string'
        ? (metadata['param'] as string)
        : undefined;
    if (metadata !== undefined) {
      // Determine the type of the parameter
      if (typeof metadata['type'] === 'string') {
        switch (metadata['type'].toLowerCase()) {
          case 'select':
            valueType = 'select';
            for (const option of metadata['options']) {
              valueOptions.push({
                label: option,
                value: option,
              });
            }
            break;
          case 'file':
            valueType = 'file';
            isSimpleValue = true; // Fake simple value for visualisation
            break;
          case 'folder':
            valueType = 'folder';
            isSimpleValue = true; // Fake simple value for visualisation
            break;
          default:
            console.log('Unknown parameter type specified: ', metadata['type']);
        }
      }
      // Check whether the parameter is bound to a workflow parameter
      if (workflowParam !== undefined) {
        const parameter = workflow_parameters[workflowParam];
        parameterValue =
          parameter?.default === undefined
            ? `(workflow parameter ${workflowParam} has no default)`
            : String(parameter.default);
        isParameterConnected = true;
      }
    }

    if (fieldSchema !== undefined) {
      const ui = fieldSchema['x-grapevne-ui'] as Record<string, unknown> | undefined;
      if (Array.isArray(fieldSchema.enum)) {
        valueType = 'select';
        for (const option of fieldSchema.enum) {
          valueOptions.push({ label: String(option), value: String(option) });
        }
      } else if (fieldSchema.type === 'boolean') {
        valueType = 'boolean';
      } else if (ui?.widget === 'file') {
        valueType = 'file';
        isSimpleValue = true;
      } else if (ui?.widget === 'folder') {
        valueType = 'folder';
        isSimpleValue = true;
      }
    }

    // Determine whether parameter is connectable - simple values only for now
    // If the key is a module root, substitute the module 'name' field as the label
    let label = `${key}${schemaRequired(paramsSchema, keylist, key) ? ' *' : ''}`;
    const isModuleRoot = checkParameter_IsModuleRoot(value);
    if (isModuleRoot && !display_module_settings) {
      if (jsonObj[key].name !== undefined) {
        label = jsonObj[key].name;
      }
    }

    // If the key is a module config, skip rendering of the key (but render children)
    const isInModuleConfigLayer = checkParameter_IsInModuleConfigLayer(node, keylist);
    if (isInModuleConfigLayer && !display_module_settings) {
      // Of the parameters in the module config layer, continue rendering only the
      // 'config' children, which contains the actual parameters
      if (key !== 'config') {
        return null;
      } else {
        return (
          <HighlightJSON
            key={(nodecount++).toString()}
            keylist={[...keylist, key]}
            json={json}
            nodeid={nodeid}
            readOnly={readOnly}
          />
        );
      }
    }

    // If 'param' is a module config, skip rendering of the key (but render children)
    const isInModuleConfig = checkParameter_IsInModuleConfig(node, keylist);
    if (
      key === 'params' &&
      hide_params_in_module_info &&
      isInModuleConfig &&
      !display_module_settings
    ) {
      return (
        <HighlightJSON
          key={(nodecount++).toString()}
          keylist={[...keylist, key]}
          json={json}
          nodeid={nodeid}
          readOnly={readOnly}
        />
      );
    }

    // Callback to update field in central state (triggers re-render)
    const setValue = (value) => {
      if (readOnly) return;
      dispatch(builderUpdateNodeInfoKey({ keys: [...keylist, key], value: value }));
    };

    return (
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          cursor: 'default',
          py: 0.4,
          px: 0.25,
          borderBottom: 1,
          borderColor: 'divider',
          overflowX: 'hidden',
        }}
        key={key}
        className="line"
      >
        {isSimpleValue ? (
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'minmax(110px, 30%) minmax(0, 1fr) auto',
              alignItems: 'center',
              gap: 0.5,
              width: '100%',
            }}
          >
            <Box sx={{ overflowX: 'hidden' }}>
              <TypoKey className="key">{label}:</TypoKey>
            </Box>
            <Box sx={{ minWidth: 0 }}>
              {valueType === 'boolean' ? (
                <EditBoxBoolean
                  value={value ? 'true' : 'false'}
                  disabled={readOnly}
                  onSave={(value) => {
                    setValue(value === 'true');
                  }}
                />
              ) : valueType === 'select' ? (
                <EditBoxSelect
                  value={value}
                  options={valueOptions}
                  onSave={setValue}
                  disabled={readOnly}
                />
              ) : valueType === 'file' ? (
                <EditBoxFile
                  id={['nodeinfo', nodeid, ...keylist, key].join('-')}
                  value={
                    typeof value === 'string'
                      ? value
                      : `${value?.['Folder'] ?? ''}/${value?.['Filename'] ?? ''}`
                  }
                  valueType={valueType}
                  onSave={setValue}
                  allowEdit={!readOnly && !isParameterConnected && !isProtectedValue}
                />
              ) : valueType === 'folder' ? (
                <EditBoxFolder
                  id={['nodeinfo', nodeid, ...keylist, key].join('-')}
                  value={value}
                  valueType={valueType}
                  onSave={setValue}
                  allowEdit={!readOnly && !isParameterConnected && !isProtectedValue}
                />
              ) : (
                <EditBoxText
                  id={['nodeinfo', nodeid, ...keylist, key].join('-')}
                  value={isParameterConnected ? parameterValue : value}
                  valueType={valueType}
                  onSave={setValue}
                  allowEdit={!readOnly && !isParameterConnected && !isProtectedValue}
                />
              )}
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'center' }}>
              {!isProtectedValue && (
                <WorkflowParamBinding keys={[...keylist, key]} bound={workflowParam} />
              )}
            </Box>
          </Box>
        ) : valueType === 'list' ? (
          <EditBoxList
            label={label}
            keyitem={key}
            keylist={keylist}
            json={json}
            onSave={setValue}
            nodecount={(nodecount++).toString()}
            readOnly={readOnly}
          />
        ) : (
          <TreeItem
            sx={{ width: '100%' }}
            itemId={(nodecount++).toString()}
            key={key}
            label={label}
          >
            <HighlightJSON
              keylist={[...keylist, key]}
              json={json}
                nodeid={nodeid}
            />
          </TreeItem>
        )}
      </Box>
    );
  });

  return <>{fieldlist}</>;
};

export default HighlightJSON;
