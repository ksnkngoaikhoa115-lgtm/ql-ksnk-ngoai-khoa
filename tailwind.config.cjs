/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{tsx,ts}', './public/connect/index.html'],
  prefix: 'tw-',
  corePlugins: {preflight:false},
  theme: {extend:{colors:{primary:'#1857c9',ink:'#102445',line:'#dce5f0'}}},
}
