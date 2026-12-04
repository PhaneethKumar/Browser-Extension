module.exports = (env, argv) => ({
	devtool: argv.mode === 'development' ? 'source-map' : false,
});