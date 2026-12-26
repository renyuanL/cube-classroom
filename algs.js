// 完整公式表。每行：編號 | 主要公式 | 其他寫法…。說明文字為自行撰寫，公式來源：
//   F2L：德魯魔方 DeroCube 整理的公式表（取自 reco.nz 的選手解法）
//   OLL、PLL：Feliks Zemdegs 與 Andy Klise 的公式表；Jb 的主要公式由呂仁園提供
// 每條公式都由 test/speed.test.js 驗證。
const Algs = (() => {
  const table = (prefix, groups) => groups.flatMap(([group, text]) => text.trim().split('\n').map(line => {
    const [no, alg, ...alts] = line.split('|').map(s => s.trim()); return { id: `${prefix} ${no}`, no, group, alg, alts };
  }));
  const F2L = table('F2L', [
    ['直接放入', `
1 | R U' R'
2 | F' U F
3 | F' U' F
4 | R U R'`],
    ['兩塊在頂層，但是分開', `
5 | R U R' U2 R U' R'
6 | F' U' F U2 F' U F
7 | R U2 R' U2 R U' R'
8 | F' U2 F U2 F' U F
9 | F' U F U F' U' F
10 | R U' R' U' R U R'
19 | R U2 R' U R U' R'
20 | F' U2 F U' F' U F
21 | R U R' U R U' R'
22 | F' U' F U' F' U F`],
    ['兩塊在頂層，黏在一起但顏色不合', `
11 | R U2 R' U F' U' F
12 | R U' R' U R U' R' U2 R U' R'
13 | F' U F U' F' U' F
14 | R U' R' U R U R'
15 | F' U F U2 R U R'
16 | R U' R' U2 F' U' F
17 | R U2 R' U' R U R'
18 | F' U2 F U F' U' F
23 | R U' R' U' R U' R' U R U' R'
24 | F' U F U F' U F U' F' U F`],
    ['角塊在槽內，邊塊在頂層', `
25 | F' U F U R U' R'
26 | R U' R' U' F' U F
27 | R U' R' U R U' R'
28 | F' U F U' F' U F
29 | F' U' F U F' U' F
30 | R U R' U' R U R'`],
    ['邊塊在槽內，角塊在頂層', `
31 | F' U F U' R U' R'
32 | R U' R' U R U' R' U R U' R'
33 | R U' R' U2 R U' R'
34 | F' U F U2 F' U F
35 | R U R' U F' U' F
36 | F' U' F U' R U R'`],
    ['兩塊都在槽內', `
37 | R U' R' U F' U2 F U2 F' U F
38 | R U' R' U' R U R' U2 R U' R'
39 | R U' R' U R U2 R' U R U' R'
40 | R U' R' U' R U' R' U F' U' F
41 | R U' R' U2 F' U' F U' F' U F`],
  ]);
  const OLL = table('OLL', [
    ['十字已經完成', `
27 | R U R' U R U2 R' | y' R' U2 R U R' U R
26 | R U2 R' U' R U' R' | y' R' U' R U' R' U2 R
21 | (R U2 R') (U' R U R') (U' R U' R') | y (R U R' U) (R U' R' U) (R U2 R')
22 | R U2 R2 U' R2 U' R2 U2 R
23 | R2 D (R' U2 R) D' (R' U2 R') | y2 R2 D' (R U2 R') D (R U2 R)
24 | (r U R' U') (r' F R F') | y (R U R D) (R' U' R D') R2
25 | y F' (r U R' U') r' F R | U' x (R' U R) D' (R' U' R) D x'`],
    ['T 形', `
33 | (R U R' U') (R' F R F')
45 | F (R U R' U') F'`],
    ['方塊形', `
5 | r' U2 R U R' U r
6 | r U2 R' U' R U' r'`],
    ['C 形', `
34 | (R U R2 U') (R' F R U) R U' F'
46 | R' U' (R' F R F') U R`],
    ['W 形', `
36 | (R' U' R U') (R' U R U) l U' R' U x | y2 (R U R' F') (R U R' U') (R' F R U') (R' F R F')
38 | (R U R' U) (R U' R' U') (R' F R F')`],
    ['角塊已經完成', `
28 | (r U R' U') M (U R U' R')
57 | (R U R' U') M' (U R U' r')`],
    ['P 形', `
31 | (R' U' F) (U R U' R') F' R
32 | R U B' (U' R' U) (R B R') | S (R U R' U') (R' F R f')
43 | y R' U' F' U F R | U' f' (L' U' L U) f
44 | f (R U R' U') f' | y2 F (U R U' R') F'`],
    ['長條形', `
51 | f (R U R' U') (R U R' U') f' | y2 F (U R U' R') (U R U' R') F'
52 | (R' U' R U' R' U) y' (R' U R) B | U (R U R' U R U') y (R U' R') F'
56 | r' U' r (U' R' U R) (U' R' U R) r' U r
55 | y (R' F R U) (R U' R2 F') R2 U' R' (U R U R')`],
    ['魚形', `
9 | (R U R' U') R' F (R2 U R' U') F' | (R' U' R) y r U' r' U r U r'
10 | (R U R' U) (R' F R F') (R U2 R') | (R U R') y (R' F R U') (R' F' R)
35 | (R U2) (R2 F R F') (R U2 R')
37 | F (R U' R' U') (R U R' F')`],
    ['騎士步', `
13 | (r U' r') (U' r U r') y' (R' U R) | U F U R U' R2 F' R U (R U' R')
14 | (R' F R) (U R' F' R) (F U' F')
16 | (r U r') (R U R' U') (r U' r')
15 | (r' U' r) (R' U' R U) (r' U r)`],
    ['不規則形', `
29 | y (R U R' U') (R U' R') (F' U' F) (R U R') | U' M U (R U R' U') (R' F R F') M'
30 | y' F U (R U2 R' U') (R U2 R' U') F' | U y' (F R' F) (R2 U' R' U') (R U R') F2
41 | (R U R' U R U2 R') F (R U R' U') F'
42 | (R' U' R U' R' U2 R) F (R U R' U') F' | y (R' F R F') (R' F R F') (R U R' U') (R U R')`],
    ['L 形', `
48 | F (R U R' U') (R U R' U') F'
47 | F' (L' U' L U) (L' U' L U) F | R' U' (R' F R F') (R' F R F') U R
49 | r U' r2 U r2 U r2 U' r
50 | r' U r2 U' r2 U' r2 U r' | y' (R U2 R' U' R U' R') F (R U R' U') F'
53 | (r' U' R U') (R' U R U') R' U2 r | y r' U2 R (U R' U' R) (U R' U r)
54 | (r U R' U) (R U' R' U) R U2 r' | y' (r U2 R' U') (R U R' U') R U' r'`],
    ['閃電形', `
7 | r U R' U R U2 r'
8 | r' U' R U' R' U2 r | y2 l' U' L U' L' U2 l
11 | r' (R2 U R' U R U2 R') U M'
12 | M' (R' U' R U' R' U2 R) U' M | y F (R U R' U') F' U F (R U R' U') F'
39 | (L F') (L' U' L U) F U' L' | F (R U R' U') F' (R' U' R U' R' U2 R)
40 | (R' F) (R U R' U') F' U R`],
    ['4 個邊塊都沒朝上', `
1 | (R U2) (R2 F R F') U2 (R' F R F')
2 | F (R U R' U') F' f (R U R' U') f' | y (r U r') U2 R U2 R' U2 (r U' r')
3 | f (R U R' U') f' U' F (R U R' U') F'
4 | f (R U R' U') f' U F (R U R' U') F'
18 | y R U2 (R2 F R F') U2 M' (U R U' r') | U' (r U R' U R U2 r') (r' U' R U' R' U2 r)
19 | M U (R U R' U') M' (R' F R F')
17 | (R U R' U) (R' F R F') U2 (R' F R F')
20 | M U (R U R' U') M2 (U R U' r') | (r U R' U') M2 (U R U' R') U' M'`],
  ]);
  const PLL = table('PLL', [
    ['只換邊塊', `
Ub | R2 U (R U R' U') R' U' (R' U R') | y2 (R' U R' U') R' U' (R' U R U) R2
Ua | (R U' R U) R U (R U' R' U') R2 | y2 (R2 U' R' U') R U R U (R U' R)
H | (M2 U M2) U2 (M2 U M2)
Z | (M2 U M2 U) (M' U2) (M2 U2 M') | y' M' U (M2 U M2) U (M' U2 M2)`],
    ['只換角塊', `
Aa | x (R' U R') D2 (R U' R') D2 R2 x' | y x' R2 D2 (R' U' R) D2 (R' U R') x
Ab | x R2 D2 (R U R') D2 (R U' R) x' | y x' (R U' R) D2 (R' U R) D2 R2 x
E | x' (R U' R' D) (R U R' D') (R U R' D) (R U' R' D') x`],
    ['換一對相鄰的角', `
Ja | (R' U L' U2) (R U' R' U2 R) L | y' (L' U' L F) (L' U' L U) L F' L2 U L
Jb | L' U R U' L U2 R' U R U2 R' | (R U R' F') (R U R' U') R' F R2 U' R'
T | (R U R' U') (R' F R2 U') R' U' (R U R' F')
Ra | (R U R' F') (R U2 R' U2) (R' F R U) (R U2 R') | y' (L U2 L' U2) L F' (L' U' L U) L F L2
Rb | (R' U2 R U2) R' F (R U R' U') R' F' R2 | (R' U2 R' D') (R U' R' D) (R U R U') (R' U' R)
F | (R' U' F') (R U R' U') (R' F R2 U') (R' U' R U) (R' U R) | y (R' U2 R' U') y (R' F' R2 U') (R' U R' F) R U' F`],
    ['換一對斜對角', `
Y | F (R U' R' U') (R U R' F') (R U R' U') (R' F R F')
V | (R' U R' U') y (R' F' R2 U') (R' U R' F) R F
Na | (R U R' U) (R U R' F') (R U R' U') (R' F R2 U') R' U2 (R U' R') | z (U R' D) (R2 U' R D') (U R' D) (R2 U' R D') R' z'
Nb | (R' U R U') (R' F' U' F) (R U R' F) R' F' (R U' R) | (R' U L' U2 R U' L) (R' U L' U2 R U' L)`],
    ['角塊和邊塊各三塊輪換', `
Ga | R2 U (R' U R' U') (R U' R2) D U' (R' U R D') | R2 u (R' U R' U') R u' R2 y' (R' U R)
Gb | (F' U' F) (R2 u R' U) (R U' R u') R2 | y' R' U' y F (R2 u R' U) (R U' R u') R2 | y' D (R' U' R U) D' (R2 U R' U) (R U' R U') R2
Gc | R2 U' (R U' R U) (R' U R2 D') (U R U' R') D | y2 R2 F2 (R U2 R U2) R' F (R U R' U') R' F R2
Gd | D' (R U R' U') D (R2 U' R U') (R' U R' U) R2 | (R U R') y' (R2 u' R U') (R' U R' u) R2`],
  ]);
  return { F2L, OLL, PLL };
})();
if (typeof module !== 'undefined') module.exports = Algs;
