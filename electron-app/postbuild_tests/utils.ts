import * as webdriver from 'selenium-webdriver';

export const RedirectConsoleLog = async (driver: webdriver.ThenableWebDriver) => {
  // Capture console.log messages for backend return values.
  console.log('::: RedirectConsoleLog');
  await driver.executeScript(`
    _msg_queue = [];
    (function() {
      var exLog = console.log;
      console.log = function() {
        exLog.apply(console, arguments);
        _msg_queue.push(arguments);
      };
      var exDebug = console.debug;
      console.debug = function() {
        exDebug.apply(console, arguments);
        _msg_queue.push(arguments);
      };
    })()
  `);
  console.log('<<< RedirectConsoleLog');
};
