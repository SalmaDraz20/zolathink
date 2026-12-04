'use strict';
const { createHandler } = require('../lib/server/confirm.cjs');
let handler;
module.exports = (req, res) => { handler = handler || createHandler(); return handler(req, res); };
