'use strict';
const {validate}=require('./manifest.cjs');
const packages=[require('./bundled/table-exporter.json'),require('./bundled/link-collector.json'),require('./bundled/header-analyzer.json'),require('./bundled/form-inspector.json'),require('./bundled/network-summary.json'),require('./bundled/page-auditor.json')];
module.exports={catalog:()=>packages.map(validate)};
