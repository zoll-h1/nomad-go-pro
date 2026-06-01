/**
 * TypeScript resolution entry. Metro picks MapboxMap.native.tsx or
 * MapboxMap.web.tsx at bundle time; this file satisfies the type checker.
 */
export { MapboxMap, pickMapImpl, distanceMeters } from './MapboxMap.web';
