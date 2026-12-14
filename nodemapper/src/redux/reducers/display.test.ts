import { displaySetFolder } from 'redux/actions';

import reducer from './display';

test('folder state is valid JSON for paths with quotes and backslashes', () => {
  const folder = 'C:\\Users\\name\\"quoted"';
  const state = reducer(undefined, displaySetFolder(folder));
  const parsed = JSON.parse(state.folderinfo) as { foldername: string; contents: unknown[] };
  expect(parsed.foldername).toBe(folder);
  expect(parsed.contents).toEqual([]);
});
