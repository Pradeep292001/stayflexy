const sharedConfig = require("../shared-design-system/tailwind.config");

/** @type {import('tailwindcss').Config} */
module.exports = {
  ...sharedConfig,
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx}",
    "./src/components/**/*.{js,ts,jsx,tsx}",
    "../shared-design-system/src/components/**/*.{js,ts,jsx,tsx}",
  ],
};
