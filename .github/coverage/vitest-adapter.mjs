import a from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
export {it, test, describe} from 'node:test';
export const expect=x=>({
 toBe:y=>a.ok(Object.is(x,y)), toEqual:y=>a.deepStrictEqual(x,y),
 toHaveLength:y=>a.equal(x.length,y),toContainEqual:y=>a.ok(x.some(z=>isDeepStrictEqual(z,y))),
 not:{toContainEqual:y=>a.ok(!x.some(z=>isDeepStrictEqual(z,y)))}
});
