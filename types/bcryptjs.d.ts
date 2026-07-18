declare module 'bcryptjs' {
  function hash(data: string, saltRounds: number): Promise<string>;
  function compare(data: string, encrypted: string): Promise<boolean>;
  namespace hash {
    function sync(data: string, saltRounds: number): string;
  }
  namespace compare {
    function sync(data: string, encrypted: string): boolean;
  }
  export { hash, compare };
}
