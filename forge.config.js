const path = require("path");

// Publish to whichever repo is building (CI sets GITHUB_REPOSITORY), defaulting to this fork.
const [repoOwner, repoName] = (
  process.env.GITHUB_REPOSITORY || "Goukihh/kenku-fm-Adblock"
).split("/");
if (!repoOwner || !repoName) {
  throw new Error(
    `GITHUB_REPOSITORY must be "owner/name", got "${process.env.GITHUB_REPOSITORY}"`
  );
}
// Upstream tags releases v1.2.3; this fork uses adblock-1.2.3.
const releaseTagPrefix = repoOwner === "owlbear-rodeo" ? "v" : "adblock-";

const config = {
  rebuildConfig: {
    onlyModules: [],
  },
  hooks: {
    // Yarn leaves node_modules/.bin links (e.g. @ghostery/adblocker-electron-preload -> electron)
    // that dangle once packaged and break the Linux makers. They're never needed at runtime.
    packageAfterPrune: async (_config, buildPath) => {
      const fs = require("fs");
      const removeBinDirs = (dir) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          if (!entry.isDirectory()) continue;
          const full = path.join(dir, entry.name);
          if (entry.name === ".bin" && path.basename(dir) === "node_modules") {
            fs.rmSync(full, { recursive: true, force: true });
          } else {
            removeBinDirs(full);
          }
        }
      };
      const nodeModules = path.join(buildPath, "node_modules");
      if (fs.existsSync(nodeModules)) removeBinDirs(nodeModules);
    },
  },
  packagerConfig: {
    executableName: "kenku-fm",
    out: "./out",
    icon: "./src/assets/icon",
    appBundleId: "com.kenku.fm",
  },
  makers: [
    {
      name: "@electron-forge/maker-squirrel",
      config: {
        name: "kenku_fm",
        setupIcon: path.join(__dirname, "src", "assets", "setup.ico"),
        loadingGif: path.join(__dirname, "src", "assets", "loading.gif"),
      },
    },
    {
      name: "@electron-forge/maker-deb",
      config: {
        name: "kenku_fm",
        productName: "Kenku FM",
        homepage: "https://kenku.fm",
        icon: path.join(__dirname, "src", "assets", "icons", "256x256.png"),
      },
    },
    {
      name: "@electron-forge/maker-zip",
      platforms: ["linux", "darwin"],
    },
    {
      name: "@reforged/maker-appimage",
      platforms: ["linux"],
      config: {
        options: {
          name: "kenku-fm",
          productName: "Kenku FM",
          genericName: "Audio Sharing",
          categories: ["AudioVideo", "Audio"],
          icon: path.join(__dirname, "src", "assets", "icons", "256x256.png"),
        },
      },
    },
    {
      name: "@electron-forge/maker-rpm",
      config: {
        name: "kenku_fm",
        productName: "Kenku FM",
        homepage: "https://kenku.fm",
        icon: path.join(__dirname, "src", "assets", "icons", "256x256.png"),
      },
    },
  ],
  publishers: [
    {
      name: "@electron-forge/publisher-github",
      config: {
        repository: {
          owner: repoOwner,
          name: repoName,
        },
        tagPrefix: releaseTagPrefix,
        prerelease: false,
        draft: false,
      },
    },
  ],
  plugins: [
    {
      name: "@electron-forge/plugin-webpack",
      config: {
        mainConfig: "./webpack.main.config.js",
        renderer: {
          config: "./webpack.renderer.config.js",
          entryPoints: [
            {
              html: "./src/index.html",
              js: "./src/renderer.ts",
              name: "main_window",
              preload: {
                js: "./src/preload.ts",
              },
            },
            {
              html: "./src/player/index.html",
              js: "./src/player/renderer.ts",
              name: "player_window",
              preload: {
                js: "./src/player/preload.ts",
              },
            },
            {
              html: "./src/audioCapture/index.html",
              js: "./src/audioCapture/renderer.ts",
              name: "audio_capture_window",
              preload: {
                js: "./src/audioCapture/preload.ts",
              },
            },
          ],
        },
        devContentSecurityPolicy: "",
      },
    },
    {
      name: "@timfish/forge-externals-plugin",
      config: {
        externals: [
          "opusscript",
          "prism-media",
          "@snazzah/davey",
          "zlib-sync",
          "@ghostery/adblocker-electron",
          "cross-fetch",
        ],
        includeDeps: true,
      },
    },
  ],
};

module.exports = config;
