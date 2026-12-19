const idPattern = /^[a-zA-Z0-9_-]{1,128}$/;
export function assertId(id:string) { if (!idPattern.test(id)) throw new Error('Invalid site or content identifier.'); }
