import React from 'react';
// Stand-in pictures, used only until real clips are added.
const scenes: ((t: number) => React.ReactNode)[] = [
  (t) => <><rect width="90" height="120" fill="#F2A65A"/><circle cx="60" cy={40 - t * 2} r="12" fill="#FFE3A8"/><path d="M-5 95L25 50 45 78 62 58 95 95V125H-5Z" fill="#7A4B5E"/><path d="M-5 105Q30 85 95 102V125H-5Z" fill="#3E2C41"/></>,
  (t) => <><rect width="90" height="120" fill="#D9E4DD"/><rect y="82" width="90" height="40" fill="#A66A43"/><path d="M24 58H62V74Q62 90 43 90T24 74Z" fill="#fff"/><path d="M62 63q12 0 10 10t-13 8" fill="none" stroke="#fff" strokeWidth="4"/><ellipse cx="43" cy="59" rx="19" ry="4" fill="#8C4A1F"/><path d={`M36 50q-5-8 0-15t${Math.sin(t * 3) * 3}-14M49 50q-5-8 0-15t${Math.cos(t * 3) * 3}-14`} fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round"/></>,
  (t) => <><rect width="90" height="120" fill="#3C7A89"/><path d="M12 122Q14 80 45 80T78 122Z" fill="#E4572E"/><circle cx={45 + Math.sin(t * 2)} cy="58" r="17" fill="#C98B62"/><path d={`M${27 + Math.sin(t * 2)} 58q0-22 18-22t18 22q-8-10-18-10t-18 10Z`} fill="#231F20"/></>,
  (t) => <><rect width="90" height="120" fill="#BFDDE6"/><rect y="62" width="90" height="60" fill="#2E86AB"/><path d={`M0 ${74 + Math.sin(t * 2)}q11-7 22 0t22 0 22 0 24 0M0 ${92 - Math.sin(t * 2)}q11-7 22 0t22 0 22 0 24 0`} fill="none" stroke="#D8F0F5" strokeWidth="2.5"/><path d="M38 60L52 60 48 68H40Z" fill="#fff"/><path d="M45 30V58H60Z" fill="#fff"/></>,
  (t) => <><rect width="90" height="120" fill="#E9D8A6"/><g transform={`rotate(${Math.sin(t * 1.5) * 3} 45 118)`}><path d="M45 122V40" stroke="#386641" strokeWidth="3"/><path d="M45 88Q18 86 14 62 40 62 45 88ZM45 72Q72 70 77 45 50 46 45 72ZM45 50Q30 40 42 20 58 34 45 50Z" fill="#52894F"/></g></>,
  () => <><rect width="90" height="120" fill="#2B2D42"/><path d="M0 45H26V122H0ZM64 32H90V122H64ZM30 66H60V122H30Z" fill="#4A4E69"/><path d="M6 55h5v6H6zM15 55h5v6h-5zM6 70h5v6H6zM70 44h5v6h-5zM80 44h5v6h-5zM80 60h5v6h-5zM36 76h5v6h-5zM49 90h5v6h-5zM70 78h5v6h-5z" fill="#FFD166"/></>,
];
export const Art: React.FC<{kind: number; t: number}> = ({kind, t}) => (
  <svg viewBox="0 0 90 120" preserveAspectRatio="xMidYMid slice" style={{width: '100%', height: '100%', display: 'block'}}>{scenes[kind % scenes.length](t)}</svg>
);
