const { boot } = require('./lib');
(async () => { const { b, errs } = await boot(process.argv[2]); console.log(errs.join('\n').slice(0, 1500)); await b.close(); })();
