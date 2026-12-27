# 魔術方塊教室

作者：呂可名、呂仁園

瀏覽器版三階魔術方塊解法教學系統，有可以操作的 3D 方塊。線上版：<https://claude.ai/artifact/76ZiHQhZhYekVCcpFq5qqf>

- **新手課程**：11 關，從認識方塊到用層先法完整還原，每關有說明、3D 示範和隨機練習題。
- **加速課程**：15 關，用「F2L 九宮格」教 41 種 F2L，再教兩段式 OLL 和 PLL，附完整公式庫、辨認練習和計時器。
- **自由轉動**：用按鈕或公式轉方塊，自動計算公式重複幾次會恢復原狀，公式可以存檔。
- **填入我的方塊**：把手上方塊的顏色填進去，檢查有沒有填錯。貼紙上可以加數字（每點一下加 1）或文字標記；格子可以留灰色，一樣能自由轉動，方便觀察特定的圖樣。
- **生成公式與文字格式**：列出能把完成的方塊轉成目前狀態的公式，以及 54 格的文字格式。面的順序是 R U F L D B，前三個字母是右手座標 x、y、z 的正方向；另外附上其他軟體常用的 U R F D L B 順序，可以貼到 cube-solver。
- **跟著還原**：從目前的方塊一步步帶著還原，每一步都有說明和動畫。可以選新手解法、進階解法（F2L 九宮格加兩段式 OLL、PLL）或完整公式，平均約 136、78、66 步（整顆轉動不算）。「步數最少」由電腦搜尋，可以限定只轉哪些層（R U F L D B M E S x y z）。

## 使用

下載後用瀏覽器打開 `index.html` 就能用，不需要伺服器或安裝。連不上網路時也能用，只有字型會改用電腦內建的。

## 測試

測試需要 [Node.js](https://nodejs.org/)，不需要安裝其他套件：

```bash
npm test
```

## 檔案

- `cube.js`：方塊模型、公式解析、合法性檢查、把空格隨機補成可還原的方塊（`node test/fill.test.js` 測試）。54 格順序與 [cube-solver](https://github.com/renyuanL/cube-solver) 相同（URFDLB）。
  可用 `A = R U R' U'` 命名、`#` 註解，`order()` 計算重複幾次會恢復原狀。
  可用 r l u d f b（連中間層一起轉）與 M E S（只轉中間層）。公式可寫 `(A)^5`、`(A)^(-1)`、`(A)'`，也接受 cube-solver 的 `(A)5`、`(A)-1`；`node test/notation.test.js` 測試。
- `solver.js`：層先法教學解法，只轉 R、U、F、L 四層。照初學者的規則走，不追求最短。
- `course.js`：新手課程 11 關的課文、示範題型與隨機出題，`node test/course.test.js` 測試。常用公式與名稱（頂十字、頂全面、頂邊角、頂3邊、頂底互換、左右插）由呂仁園提供。
- `algs.js`：41 種 F2L（德魯魔方 DeroCube 整理，取自 reco.nz）、57 種 OLL 與 21 種 PLL（Feliks Zemdegs 與 Andy Klise）的公式。
- `optimal.js`：步數最少解法。先用雙向搜尋找可以證明的最短解，找不到再用兩段式搜尋（Kociemba）在時限內盡量縮短，並用 Schreier-Sims 判斷只用選定的層能不能還原。每一層轉 90 或 180 度算一步，整顆轉動不算。`node test/optimal.test.js` 驗證。
- `speed.js`：加速課程 15 關、辨認情形、出題與計時器平均。F2L 九宮格的編號法與 a、c、e 系列由呂仁園提供，整理成兩種結尾與第一組對照。`node test/speed.test.js` 驗證每條公式，並確認三組公式不重複、完整涵蓋所有情形。
- `record.js`：存檔格式（方塊狀態、完整解法、進度），`node test/record.test.js` 測試。登入時存在使用者自己的私人空間，直接開檔案時存在瀏覽器，也能存成 .json 檔。
- `app.js`、`style.css`、`index.html`：3D 方塊與介面。
  三面鏡子映出左(L)、後(B)、下(D)三面，直接看得到的右(R)、上(U)、前(F)各有一片寫著名稱的透明外框；做法參考 cube-solver，可用「收起鏡子」關閉。
- `test/solver.test.js`：`node test/solver.test.js 20000` 會還原 2 萬組打亂，並檢查每一段都有達成目標。

## 其他說明

「照公式轉」的文字可以存成公式檔 `.cubeseq`：UTF-8 純文字，與 cube-solver 的打亂序列檔相同，可以互相開。claude.ai 只允許下載常見副檔名，所以在那裡會存成 `名稱.cubeseq.txt`。

標記和灰色格會跟著貼紙一起移動，也會一起存檔。有灰色格的方塊沒有解法，要填滿才能「跟著還原」。六個中心要用來判斷拿法，所以可以加標記，但不能留灰色。

預設拿法（原視角）是「右上前=紅黃藍」，可在「設定原視角」更改。教學一律從黃色朝上開始，拿法不同時第一步會先翻面。分段順序沿用 cube-solver 的 `lbl.yaml`，只把底層十字拆成「小花」和「白色十字」。

## 來源

- 方塊模型、合法性檢查與解法分段源自呂可名的 [cube-solver](https://github.com/renyuanL/cube-solver)。
- F2L 公式：德魯魔方 DeroCube 整理（取自 reco.nz 的選手解法）。OLL 與 PLL 公式：Feliks Zemdegs 與 Andy Klise。
- 說明文字與圖為自製。

## 存檔格式（.json）

- `order`：面的順序，`RUFLDB`。`facelets` 和 `marks` 都照這個順序，每面 9 格，從左到右、從上到下。
- `hold`：拿法，例如「右上前=紅黃藍」，表示 R 是紅、U 是黃、F 是藍。
- `facelets`：每一格屬於哪一面，中心依序是 R U F L D B，`.` 是灰色格。搭配 `hold` 就知道每一格的顏色。
- `generate`：生成公式。從同樣拿法的完成方塊開始，照著轉就會變成這顆。
- `solutions`：四種解法（新手解法、進階解法、完整公式、步數最少）。`steps` 是步數，轉一層算一步，整顆轉動另外記在 `rotations`；`stages` 是每一段的公式。步數最少另外記 `layers`（可以轉的層）、`proven`（是否證明最短）和 `least`（已確認至少要幾步）。
- `method`、`pos`：存檔時正在用的解法和做到第幾個動作。沒有 `method` 就是新手解法。
- `solution`：正在用的解法，包含網頁顯示的說明。`focus` 是這一步要找的塊，用固定的顏色代號：U 黃、R 橘、F 綠、D 白、L 紅、B 藍。

較舊的存檔用 `state` 記錄每一格的顏色（代號同 `focus`），一樣可以讀。沒有 `order` 的，面的順序是 U R F D L B。
