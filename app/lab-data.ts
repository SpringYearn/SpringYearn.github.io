type LabCopy = { en: string; zh: string };
export type LabCheckpoint = { date: string; title: LabCopy; body: LabCopy };
export type LabExperiment = {
  id: string; date: { created: string; updated: string }; title: string; type: string;
  platform?: "resolve" | "blender";
  history: LabCheckpoint[];
  status: LabCopy; body: LabCopy;
  checkpoint?: { date: string; status: LabCopy; body: LabCopy };
};

export const labExperiments: LabExperiment[] = [
  {
    id: "LAB-01",
    date: {"created":"2026-09-06","updated":"2026-12-20"},
    title: "FusionDynamics2D",
    type: "Fusion Lua / Physics",
    status: { en: "0.8.1-performance", zh: "0.8.1-performance" },
    body: {
      en: "Set up gravity and collisions in Fusion, preview the motion, then bake it to keyframes. The tool flags stale previews before you bake again.",
      zh: "在 Fusion 設定重力與碰撞，預覽動作後再烘焙成關鍵影格。重新烘焙前，工具會提醒你預覽是否已過期。",
    },
    checkpoint: {
      date: "2026.09",
      status: { en: "0.3.5 / verified checkpoint", zh: "0.3.5／已驗證 checkpoint" },
      body: {
        en: "Latest verified checkpoint: 0.3.5-perbody. Per-object start frames, text/Follower animation handoff, Alpha handling and native keyframe Bake fixes are in place; 158 tests pass, with 46 Lua/Fuse files and 2 preview JavaScript files passing syntax checks. Resolve 21 visual acceptance, split-speed and hands-on workflow validation still remain.",
        zh: "目前可驗證的最新 checkpoint 為 0.3.5-perbody。已完成每物件獨立起始影格、文字／Follower 動畫接手、Alpha 處理與原生關鍵幀 Bake 修正；158 項測試全數通過，46 份 Lua／Fuse 與 2 份預覽 JavaScript 亦通過語法檢查。Resolve 21 實機畫面、拆分速度與整體操作流程仍待最終驗收。",
      },
    },
    history: [
      {
        "date": "2026-09-06",
        "title": {
          "en": "0.1.0 / MVP",
          "zh": "0.1.0 / MVP"
        },
        "body": {
          "en": "CPU physics, native Bake, Undo and backup baseline.",
          "zh": "建立 CPU 物理、原生 Bake、Undo 與備份底座。"
        }
      },
      {
        "date": "2026-09-30",
        "title": {
          "en": "0.3.5-perbody",
          "zh": "0.3.5-perbody"
        },
        "body": {
          "en": "Per-object start frames and animation handoff; 158 automated tests passed.",
          "zh": "逐物件起始影格與動畫接手；158 項自動測試通過。"
        }
      },
      {
        "date": "2026-10-02",
        "title": {
          "en": "0.4.0-dynamics",
          "zh": "0.4.0-dynamics"
        },
        "body": {
          "en": "Added specified motion, joints, force fields and events; host tests 1–4 reported passing.",
          "zh": "加入指定運動、關節、力場與事件；主機測試 1–4 回報通過。"
        }
      },
      {
        "date": "2026-10-03",
        "title": {
          "en": "0.4.1-usability",
          "zh": "0.4.1-usability"
        },
        "body": {
          "en": "Reset / clear controls, source-adjacent layout and exact linear-key merging; new host checks pending.",
          "zh": "新增重設／清除、來源附近排版與精確直線鍵合併；新版實機確認待完成。"
        }
      },
      {
        "date": "2026-10-08",
        "title": { "en": "0.5.0-authoring", "zh": "0.5.0-authoring" },
        "body": {
          "en": "Capsules, collision filters, density mass, presets and scene / contour import; 338 local tests passed, native Mask adapter and host checks pending.",
          "zh": "加入膠囊、碰撞篩選、密度質量、預設與場景／輪廓匯入；338 項本地測試通過，原生 Mask 適配與實機仍待確認。"
        }
      },
      {
        date: "2026-11-22",
        title: { en: "0.6.4 / UI", zh: "0.6.4 / UI" },
        body: {
          en: "Added side grips and a second row for World and Tools. Simulation and bake controls stay in view.",
          zh: "新增左右拖曳把手，把「世界」和「工具」移至第二排，模擬與烘焙按鈕常駐底部。",
        },
      },
      {
        date: "2026-12-20",
        title: { en: "0.8.1-performance", zh: "0.8.1-performance" },
        body: {
          en: "In a local test with 200 objects over 240 frames, median simulation time fell from 14.53 to 6.14 seconds. Resolve testing is still pending.",
          zh: "在 200 個物件、240 格的本機測試中，模擬時間中位數從 14.53 秒降至 6.14 秒。仍待 Resolve 實機驗證。",
        },
      },
    ],
  },
  {
    id: "LAB-02",
    date: {"created":"2026-09-16","updated":"2026-09-16"},
    title: "Paint Bucket / Flood Fill",
    type: "Fusion Fuse",
    status: { en: "Working", zh: "可用" },
    body: {
      en: "A Photoshop-like connected-area fill tool for Fusion. It reads upstream RGBA and supports tolerance, 4/8-way connectivity, alpha handling and blend controls; early crash and loading issues were fixed during testing.",
      zh: "為 Fusion 製作的類 Photoshop 連通區域填色工具，可讀取上游 RGBA，支援容差、4／8 向連通、Alpha 與 Blend 控制；早期新增節點閃退與載入問題已在測試中修正。",
    },
    history: [
      {
        "date": "2026-09-16",
        "title": {
          "en": "0.1",
          "zh": "0.1"
        },
        "body": {
          "en": "Connected-area fill with tolerance and alpha controls.",
          "zh": "建立連通填色、容差與 Alpha 控制。"
        }
      },
      {
        "date": "2026-09-16",
        "title": {
          "en": "0.1.4",
          "zh": "0.1.4"
        },
        "body": {
          "en": "Removed unsafe pixel reads during PreCalc to address early Resolve crashes.",
          "zh": "移除 PreCalc 階段的不安全像素讀取，修正早期 Resolve 閃退問題。"
        }
      }
    ],
  },
  {
    id: "LAB-03",
    date: {"created":"2026-09-23","updated":"2026-09-24"},
    title: "Lens Dirt",
    type: "Fusion / Lens FX",
    status: { en: "Functional prototype", zh: "可用原型" },
    body: {
      en: "An Ignite-inspired Lens Dirt replacement exploring light and dirt layers, external dirt maps, mirrored ghosting, radial blur, and Screen / Add compositing. The prototype was iterated against reference outputs and mix behavior.",
      zh: "以 Ignite Lens Dirt 為參考製作的替代實驗，包含 Light／Dirt Layer、外部 Dirt Map、鏡像鬼影、Radial Blur 與 Screen／Add 合成，並依參考輸出反覆調整混合行為。",
    },
    history: [
      {
        "date": "2026-09-23",
        "title": {
          "en": "0.1",
          "zh": "0.1"
        },
        "body": {
          "en": "Initial native Fusion macro with procedural dirt.",
          "zh": "初版 Fusion 原生 Macro，以程序化雜訊產生污漬。"
        }
      },
      {
        "date": "2026-09-24",
        "title": {
          "en": "0.91 / 0.92",
          "zh": "0.91 / 0.92"
        },
        "body": {
          "en": "Direct installation and black-output fixes.",
          "zh": "加入直接安裝版本，修正黑畫面輸出。"
        }
      },
      {
        "date": "2026-09-24",
        "title": {
          "en": "0.93 FullBlend",
          "zh": "0.93 FullBlend"
        },
        "body": {
          "en": "Refined full blend controls while preserving the Lens Dirt pipeline.",
          "zh": "完善完整混合控制，保留原 Lens Dirt 處理管線。"
        }
      }
    ],
  },
  {
    id: "LAB-04",
    date: {"created":"2026-09-16","updated":"2026-09-22"},
    title: "TraceGraph OFX",
    type: "C++ / OpenFX 1.4",
    status: { en: "In development", zh: "持續開發" },
    body: {
      en: "A native OFX experiment for Resolve 21 combining tracking data with procedural FUI overlays. Core phases and safety tests progressed, while final Windows and Resolve integration validation remains part of development.",
      zh: "面向 Resolve 21 的原生 OFX 實驗，將追蹤資料與程序化 FUI Overlay 結合。核心階段與安全測試已有進展，Windows 與 Resolve 的最終整合驗證仍持續進行。",
    },
    history: [
      {
        "date": "2026-09-16",
        "title": {
          "en": "0.1.0 / preview",
          "zh": "0.1.0 / preview"
        },
        "body": {
          "en": "Windows x64 preview of tracking and procedural FUI overlays.",
          "zh": "建立 Windows x64 追蹤與程序化 FUI Overlay 預覽版。"
        }
      },
      {
        "date": "2026-09-22",
        "title": {
          "en": "0.2.6",
          "zh": "0.2.6"
        },
        "body": {
          "en": "Windows release / test-build iteration.",
          "zh": "完成 Windows 發行與測試包迭代。"
        }
      },
      {
        "date": "2026-09-22",
        "title": {
          "en": "0.2.7 / GPU experimental",
          "zh": "0.2.7 / GPU experimental"
        },
        "body": {
          "en": "GPU test build delivered; final Resolve integration remains in development.",
          "zh": "交付 GPU 實驗測試版；Resolve 最終整合仍在開發。"
        }
      }
    ],
  },
  {
    id: "LAB-05",
    date: {"created":"2026-09","updated":"2026-09"},
    title: "Gaussian Splatting OFX",
    type: "C++ / OpenFX",
    status: { en: "Research / design", zh: "研究／設計階段" },
    body: {
      en: "A proposed Resolve OFX workflow for loading and manipulating Gaussian Splatting assets such as .ply, .splat and .ksplat, with transform, opacity, SH, quality and depth controls explored at the design stage.",
      zh: "研究如何在 Resolve OFX 中載入與操作 Gaussian Splatting 資產，例如 .ply、.splat、.ksplat，並規劃 Transform、Opacity、SH、Quality 與 Depth 等控制。",
    },
    history: [
      {
        "date": "2026-09",
        "title": {
          "en": "Research / design",
          "zh": "Research / design"
        },
        "body": {
          "en": "Planned asset formats, transforms, SH and depth controls; no build recorded.",
          "zh": "規劃資產格式、Transform、SH 與 Depth 控制，尚無程式版本。"
        }
      }
    ],
  },
  {
    id: "LAB-06",
    date: {"created":"2026-09-01","updated":"2026-09-01"},
    title: "Resolve Neural Compat",
    type: "OFX / Windows x64",
    status: { en: "Tested in Edit", zh: "Edit 頁面實測" },
    body: {
      en: "A lightweight compatibility experiment using multithreaded CPU edge-aware denoising and detail reconstruction. The Windows x64 OFX was successfully used on a 1080p Edit page workflow; Fusion remained outside that test.",
      zh: "以多執行緒 CPU 邊緣感知降噪與細節重建製作的相容性實驗。Windows x64 OFX 已在 1080p Edit 頁面成功使用，Fusion 當時未納入實測。",
    },
    history: [
      {
        "date": "2026-09-01",
        "title": {
          "en": "1.0.0 / x64",
          "zh": "1.0.0 / x64"
        },
        "body": {
          "en": "CPU edge-aware denoising and detail reconstruction; 1080p Edit usage reported.",
          "zh": "建立 CPU 邊緣感知降噪與細節重建，已有 1080p Edit 使用回報。"
        }
      }
    ],
  },
  {
    id: "LAB-07",
    date: {"created":"2026-04","updated":"2026-04"},
    title: "BaoGlitch",
    type: "Fusion Fuse",
    status: { en: "Early prototype", zh: "早期原型" },
    body: {
      en: "An early Resolve-compatible glitch Fuse skeleton with Amount, Jitter and Seed controls. It began as a pass-through testbed for displacement, RGB split, scanline noise and horizontal jitter experiments.",
      zh: "早期的 Resolve 相容 Glitch Fuse 骨架，具備 Amount、Jitter、Seed 控制，最初作為 Displace、RGB Split、Scanline Noise 與 Horizontal Jitter 的測試底座。",
    },
    history: [
      {
        "date": "2026-04",
        "title": {
          "en": "Early prototype",
          "zh": "Early prototype"
        },
        "body": {
          "en": "Pass-through glitch skeleton with Amount, Jitter and Seed.",
          "zh": "建立 Amount、Jitter、Seed 控制的 pass-through Glitch 骨架。"
        }
      }
    ],
  },
  {
    id: "LAB-08",
    date: {"created":"2026-04","updated":"2026-04"},
    title: "Simple Glitch",
    type: "Fusion Fuse",
    status: { en: "Compatibility prototype", zh: "相容性原型" },
    body: {
      en: "A minimal pass-through Fuse created while testing the Fusion loading path. Together with a Hello Fuse check, it helped verify that the local Fuse search path and registration flow were working before larger experiments.",
      zh: "為測試 Fusion 載入流程製作的最小化 pass-through Fuse，並搭配 Hello Fuse 驗證本機 Fuse 搜尋路徑與註冊流程，作為後續較大型實驗的基礎。",
    },
    history: [
      {
        "date": "2026-04",
        "title": {
          "en": "Loading checkpoint",
          "zh": "Loading checkpoint"
        },
        "body": {
          "en": "Minimal pass-through and Hello Fuse loading-path checks.",
          "zh": "以最小 pass-through 與 Hello Fuse 檢查載入路徑。"
        }
      }
    ],
  },
  {
    id: "LAB-09",
    date: {"created":"2026-09-30","updated":"2026-12-22"},
    title: "SY_Handwriter",
    type: "Fusion Lua / Handwriting",
    status: { en: "0.6.0 / Text+", zh: "0.6.0 / Text+" },
    body: {
      en: "Animate Text+ one stroke at a time in the original font. Set the start time and duration independently in frames or seconds. The tool includes stroke data for 9,574 Chinese characters.",
      zh: "保留 Text+ 原字型，讓文字一筆一畫寫出來。開始時間和書寫時長可分別用影格或秒數設定，內附 9,574 個中文字的筆順。",
    },
    history: [
      {
        "date": "2026-10-02",
        "title": {
          "en": "0.1.0 / MVP",
          "zh": "0.1.0 / MVP"
        },
        "body": {
          "en": "Initial Text+ animation prototype.",
          "zh": "建立初版 Text+ 動畫原型。"
        }
      },
      {
        "date": "2026-10-03",
        "title": {
          "en": "0.2.0 / 0.2.1",
          "zh": "0.2.0 / 0.2.1"
        },
        "body": {
          "en": "Independent stroke Write On and corrected PolylineStroke coordinates.",
          "zh": "加入獨立逐筆 Write On，並修正 PolylineStroke 座標。"
        }
      },
      {
        "date": "2026-10-03",
        "title": {
          "en": "0.3.0 Test 4",
          "zh": "0.3.0 Test 4"
        },
        "body": {
          "en": "Fitted stroke paths and brush coverage to rendered Text+ Alpha; host checks pending.",
          "zh": "以渲染後 Text+ Alpha 貼合筆畫與筆刷覆蓋；實機確認待完成。"
        }
      },
      {
        date: "2026-10-11",
        title: { en: "0.4.0 / glyph fitting", zh: "0.4.0／字形貼合" },
        body: {
          en: "Added glyph segmentation and skeleton fitting, plus 9,574 Chinese stroke records; host checks pending.",
          zh: "加入字形分割、骨架貼合與 9,574 個中文字筆順資料；實機確認待完成。",
        },
      },
      {
        date: "2026-10-11",
        title: { en: "0.5.0 / stroke regions & tracking", zh: "0.5.0／逐筆區域與追蹤" },
        body: {
          en: "Per-stroke regions, frame-by-frame Follower baking and custom Unicode data; 62 local checks passed, host validation pending.",
          zh: "加入逐筆區域、Follower 逐幀烘焙與 Unicode 自訂筆順；62 項本地檢查通過，實機仍待確認。",
        },
      },
      {
        date: "2026-12-22",
        title: { en: "0.6.0 / Text+", zh: "0.6.0 / Text+" },
        body: {
          en: "Improved fine lines and crossing strokes. The installer backs up the previous version and keeps custom strokes and presets.",
          zh: "改善細線和筆畫交叉處的顯示。安裝時會備份舊版，並保留自訂筆順和預設。",
        },
      },
    ],
  },
  {
    id: "LAB-10",
    date: { created: "2026-10-12", updated: "2026-12-26" },
    title: "Nebulosity Resolve",
    type: "Fusion / OpenFX / 3D Volume",
    status: { en: "0.9.0 / Win64", zh: "0.9.0 / Win64" },
    body: {
      en: "Place clouds and fog in a tracked shot and watch the result in the Fusion Viewer as you adjust it. Choose Done to apply the changes to the node or Cancel to discard them.",
      zh: "在追蹤過的鏡頭裡放入雲霧，邊調整邊看 Fusion 檢視器裡的合成結果。按「完成」才會寫入節點，按「取消」即可放棄這次調整。",
    },
    history: [
      {
        date: "2026-10-12",
        title: { en: "0.1–0.3 / volume prototype", zh: "0.1–0.3／體積原型" },
        body: {
          en: "Built the initial Fusion / OpenFX volume tool, Chinese presets and 3D camera workflow.",
          zh: "建立 Fusion／OpenFX 體積工具、中文預設與 3D 攝影機流程。",
        },
      },
      {
        date: "2026-10-13",
        title: { en: "0.4.0 / preview & smoke cache", zh: "0.4.0／預覽與煙霧快取" },
        body: {
          en: "Improved preview speed and added smoke-cache resume; 65 native 1080p frames and isolated installer checks passed.",
          zh: "加速預覽並加入煙霧快取續算；65 幀原生 1080p 輸出與隔離安裝器檢查通過。",
        },
      },
      {
        date: "2026-10-13",
        title: { en: "0.5.0 / CameraTracker placement", zh: "0.5.0／CameraTracker 定位" },
        body: {
          en: "Added draggable 3D placement and full transform baking; 52 native frames passed, real-footage tracking checks pending.",
          zh: "加入可拖動的 3D 定位與完整變換烘焙；52 幀原生輸出通過，實拍追蹤驗證待完成。",
        },
      },
      {
        date: "2026-12-03",
        title: { en: "0.6.0 / CameraTracker", zh: "0.6.0 / CameraTracker" },
        body: {
          en: "Draft and Balanced previews now composite fog over the full-resolution shot to keep fine edges intact.",
          zh: "草稿與平衡模式改以原始解析度素材合成雲霧，保留細線與半透明邊緣。",
        },
      },
      {
        date: "2026-12-26",
        title: { en: "0.9.0 / Fusion Viewer", zh: "0.9.0 / Fusion Viewer" },
        body: {
          en: "Live previews now update as you drag a slider. Collapse the preset library to make more room for the shot.",
          zh: "拖動滑桿時可即時預覽合成結果。收合預設庫，就能騰出更多空間看畫面。",
        },
      },
    ],
  },
  {
    id: "LAB-11",
    date: { created: "2026-10-30", updated: "2026-12-26" },
    title: "CurveDrag OFX",
    type: "OpenFX / Curve Distortion",
    status: { en: "0.6.0 / Windows x64", zh: "0.6.0 / Windows x64" },
    body: {
      en: "Pull pixels along a four-point Bézier curve in Fusion. Five luminance weights let you stretch the highlights while holding the shadows in place, or do the reverse.",
      zh: "沿四點貝茲曲線拉動畫面，用五段亮度權重控制變形。可以只拉開亮部、保留陰影，也可以反過來。",
    },
    history: [
      {
        date: "2026-10-30",
        title: { en: "0.1.0 / First Windows prototype", zh: "0.1.0 / 首個 Windows 原型" },
        body: {
          en: "Built the Win64 bundle and tested rendering in a mock host and installation in an isolated directory.",
          zh: "完成 Win64 套件，通過模擬宿主渲染與隔離安裝測試。",
        },
      },
      {
        date: "2026-11-22",
        title: { en: "0.3.0 / Fusion", zh: "0.3.0 / Fusion" },
        body: {
          en: "The Windows x64 package includes a one-click installer and a separate launcher that needs no administrator rights.",
          zh: "Windows x64 版加入一鍵安裝程式，也能用免管理員權限的啟動器開啟 Resolve。",
        },
      },
      {
        date: "2026-12-26",
        title: { en: "0.6.0 / GPU", zh: "0.6.0 / GPU" },
        body: {
          en: "The GPU reuses data while the curve stays put. Quick drags update once per redraw, and you can undo the entire drag in one step.",
          zh: "曲線不變時，GPU 會沿用已算好的資料。快速拖曳時會合併更新，復原一次就能回到拖曳前的位置。",
        },
      },
    ],
  },
  {
    id: "LAB-12",
    date: { created: "2026-09", updated: "2026-11-21" },
    title: "SY_WarpChroma",
    type: "Fusion / DCTL",
    status: { en: "1.0 / Resolve 21", zh: "1.0 / Resolve 21" },
    body: {
      en: "Warp the image and offset its color channels in Resolve 21. This package includes a Fusion Fuse, a DCTL and a preset. The separate OpenFX prototype is still in development.",
      zh: "在 Resolve 21 扭曲畫面並錯開色彩通道。下載包內含 Fusion Fuse、DCTL 和預設檔。獨立的 OpenFX 版本仍在開發中。",
    },
    history: [
      {
        date: "2026-09",
        title: { en: "Initial effect source", zh: "效果原始碼" },
        body: {
          en: "Packaged the first chromatic warp source and build configuration for Resolve.",
          zh: "整理色彩扭曲效果的初版原始碼與 Resolve 編譯設定。",
        },
      },
      {
        date: "2026-10-05",
        title: { en: "CPU / CUDA separation", zh: "拆分 CPU / CUDA" },
        body: {
          en: "Separated the CPU warp helpers and CUDA kernel while investigating OpenFX host integration.",
          zh: "拆分 CPU 扭曲邏輯與 CUDA 核心，並排查 OpenFX 宿主介接。",
        },
      },
      {
        date: "2026-11-21",
        title: { en: "1.0 / Fuse + DCTL", zh: "1.0 / Fuse + DCTL" },
        body: {
          en: "Packaged the Fuse and DCTL with Windows install and uninstall scripts for Resolve 21.",
          zh: "整合 Fuse、DCTL 與 Resolve 21 的 Windows 安裝及解除安裝腳本。",
        },
      },
    ],
  },
  {
    id: "LAB-13",
    date: { created: "2026-10-12", updated: "2026-12-23" },
    title: "SY Render",
    type: "Blender / Render Engine",
    platform: "blender",
    status: { en: "0.2.6 / Blender 4.5 / Windows x64", zh: "0.2.6 / Blender 4.5 / Windows x64" },
    body: {
      en: "Render with SY in Blender 4.5 on Windows. Install the ZIP directly from disk, then select SY Render. On RTX cards, the viewport tries Vulkan first and falls back to OpenGL if needed.",
      zh: "在 Windows 版 Blender 4.5 從磁碟安裝 ZIP，再選擇 SY Render 渲染引擎。使用 RTX 顯示卡時，視窗預覽會優先使用 Vulkan，必要時切回 OpenGL。",
    },
    history: [
      {
        date: "2026-10-21",
        title: { en: "Native / Second reflection bounce", zh: "原生版 / 第二次反射" },
        body: {
          en: "Checked a second reflection bounce on mirror, rough metal and coated materials in native renders.",
          zh: "加入第二次反射，完成鏡面、粗糙金屬及鍍膜等材質的原生輸出檢查。",
        },
      },
      {
        date: "2026-10-23",
        title: { en: "Native / Volume shadow experiment", zh: "原生版 / 體積陰影實驗" },
        body: {
          en: "Volume shadow tagging matched the control renders. Timing varied by scene, so the prototype stays opt-in.",
          zh: "體積陰影標記去重的輸出與對照一致。速度因場景而異，維持為選用實驗。",
        },
      },
      {
        date: "2026-10-23",
        title: { en: "0.1.2 / Add-on installer fix", zh: "0.1.2 / 外掛安裝修正" },
        body: {
          en: "Fixed Blender’s archive detection and verified install, engine selection and F12 output in an isolated profile.",
          zh: "修正 Blender 對安裝包的辨識，在獨立設定中確認安裝、引擎選取與 F12 輸出。",
        },
      },
      {
        date: "2026-12-08",
        title: { en: "0.1.2 / Windows x64", zh: "0.1.2 / Windows x64" },
        body: {
          en: "The Windows x64 add-on is available as a single ZIP. Choose Install from Disk in Blender 4.5 and select the ZIP without unpacking it.",
          zh: "提供 Windows x64 外掛包。在 Blender 4.5 選擇「從磁碟安裝」，直接選取 ZIP，無須解壓縮。",
        },
      },
      {
        date: "2026-12-23",
        title: { en: "0.2.6 / Vulkan", zh: "0.2.6 / Vulkan" },
        body: {
          en: "Large meshes and dense fog use less duplicate data in the viewport. F12 renders keep your original output settings.",
          zh: "預覽大型網格和濃霧時，減少重複儲存的資料。按 F12 渲染仍沿用原本的輸出設定。",
        },
      },
    ],
  },
  {
    id: "LAB-14",
    date: { created: "2026-12-11", updated: "2026-12-26" },
    title: "AtmosForge",
    type: "Blender / Atmosphere",
    platform: "blender",
    status: { en: "1.4.2 / Blender 4.5+", zh: "1.4.2 / Blender 4.5+" },
    body: {
      en: "Layer rain, snow, petals and wind in Blender. Pack the scene and its external caches to render on another machine without installing AtmosForge there.",
      zh: "在 Blender 疊加雨雪、花瓣與風帶。將場景連同外部快取一起打包，就能交給沒裝 AtmosForge 的電腦渲染。",
    },
    history: [
      {
        date: "2026-12-15",
        title: { en: "1.3.1 / Cycles", zh: "1.3.1 / Cycles" },
        body: {
          en: "Fixed a crash that could occur when enabling the rigid body disk cache.",
          zh: "修正啟用剛體磁碟快取時 Blender 可能意外關閉的問題。",
        },
      },
      {
        date: "2026-12-26",
        title: { en: "1.4.2 / Geometry Nodes", zh: "1.4.2 / Geometry Nodes" },
        body: {
          en: "Faster frame changes and material updates in layered scenes. You can upgrade individual layers in older scenes.",
          zh: "加快多圖層場景的換幀與材質同步。舊場景可以逐層升級。",
        },
      },
    ],
  },
  {
    id: "LAB-15",
    date: { created: "2026-11-11", updated: "2026-12-23" },
    title: "Valorant Replay Studio",
    type: "Blender / Replay",
    platform: "blender",
    status: { en: "0.7.19 / Windows x64", zh: "0.7.19 / Windows x64" },
    body: {
      en: "Choose a player and a time range in a VALORANT replay, then reframe the shot in Blender 4.5. The ZIP includes the Windows installer and matching add-on. Installation needs an internet connection.",
      zh: "從 VALORANT 回放選出玩家和片段，再到 Blender 4.5 重新安排鏡位。ZIP 內含 Windows 安裝程式與同版外掛，安裝時需要連網。",
    },
    history: [
      {
        date: "2026-12-13",
        title: { en: "0.6.24 / Blender 4.5", zh: "0.6.24 / Blender 4.5" },
        body: {
          en: "The package pairs the Windows x64 installer with the matching Blender add-on and release checksums.",
          zh: "整合 Windows x64 安裝程式、同版本的 Blender 外掛與發行檔校驗碼。",
        },
      },
      {
        date: "2026-12-23",
        title: { en: "0.7.19 / Blender 4.5", zh: "0.7.19 / Blender 4.5" },
        body: {
          en: "White maps now show shallow water and reflections. Adjust waves and ripples separately in Blender. Re-export older scenes to use these controls.",
          zh: "純白地圖加入淺水與倒影，可在 Blender 分別調整風浪和漣漪。舊場景需重新匯出才能使用。",
        },
      },
    ],
  },
  {
    id: "LAB-16",
    date: { created: "2026-12-04", updated: "2026-12-21" },
    title: "SY Plugin Manager",
    type: "Fusion / Plug-ins",
    status: { en: "2026.12.21 / Windows 11 / PowerShell 5.1", zh: "2026.12.21 / Windows 11 / PowerShell 5.1" },
    body: {
      en: "Import your own plug-ins on Windows 11. Check for missing files, preview an update with Dry Run or roll back to a saved version. The library starts empty and scheduled checks are off.",
      zh: "在 Windows 11 匯入自己的外掛，檢查有沒有缺檔。更新前可用 Dry Run 預覽變更，也能退回已保存的版本。首次啟動時清單為空，排程檢查預設關閉。",
    },
    history: [
      {
        date: "2026-12-04",
        title: { en: "Windows 11 / WPF", zh: "Windows 11 / WPF" },
        body: {
          en: "Added file checks, backup and rollback for managed plug-ins. Includes the Traditional Chinese PowerShell interface.",
          zh: "加入受管理外掛的檔案檢查、備份與版本回復，提供繁體中文 PowerShell 操作介面。",
        },
      },
      {
        date: "2026-12-21",
        title: { en: "OFX / Fusion", zh: "OFX / Fusion" },
        body: {
          en: "Manage supported shared OFX plug-ins and their Fusion panels together. Close Resolve and Fusion before using administrator mode to update shared files.",
          zh: "支援的共用 OFX 外掛可連同 Fusion 面板一起管理。請先關閉 Resolve 和 Fusion，再用管理員模式更新共用檔案。",
        },
      },
    ],
  },
  {
    id: "LAB-17",
    date: { created: "2026-12-09", updated: "2026-12-22" },
    title: "CityFoundry",
    type: "Fusion / 3D",
    status: { en: "1.3.1 / Resolve Studio 21.2", zh: "1.3.1 / Resolve Studio 21.2" },
    body: {
      en: "Draw a footprint or pick one of 34 building styles. Lay out up to 30 buildings in Fusion, then return to the nodes to adjust floors, façades and lighting. Built for Resolve Studio 21.2 on Windows.",
      zh: "手繪地基，或從 34 種建築樣式開始。在 Fusion 一次排列最多 30 棟建築，之後還能回到節點修改樓層、立面與燈光。適用於 Windows 版 Resolve Studio 21.2。",
    },
    history: [
      {
        date: "2026-12-09",
        title: { en: "1.2.0 / Fusion + Edit", zh: "1.2.0 / Fusion + Edit" },
        body: {
          en: "Added 34 building styles and color controls. The Edit page includes separate tower and skyline generators.",
          zh: "提供 34 款建築樣式與配色控制，剪輯頁可分別生成單棟建築或天際線。",
        },
      },
      {
        date: "2026-12-22",
        title: { en: "1.3.1 / Fusion", zh: "1.3.1 / Fusion" },
        body: {
          en: "Fixed connections between identically named nodes in different buildings. Building a city and updating previews now take less time.",
          zh: "修正不同建築的同名節點互相誤接的問題，並加快城市生成與預覽更新。",
        },
      },
    ],
  },
];
