const { defineConfig } = require("cypress");

module.exports = defineConfig({
  e2e: {
    baseUrl: "https://alarmlar-sustu.ai.studio",
    viewportWidth: 390,
    viewportHeight: 844,
    defaultCommandTimeout: 15000,
    video: true,
    supportFile: false,
  },
});