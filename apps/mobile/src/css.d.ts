// Metro/Expo handle CSS imports at bundle time; declare them for TypeScript.
declare module '*.css';
declare module '*.module.css' {
  const classes: { readonly [key: string]: string };
  export default classes;
}
