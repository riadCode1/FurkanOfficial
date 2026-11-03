const fs = require("node:fs");
const path = require("node:path");
const { withDangerousMod } = require("@expo/config-plugins");

module.exports = function withAndroidAdhanSounds(config) {
  return withDangerousMod(config, ["android", async (modConfig) => {
    const projectRoot = modConfig.modRequest.projectRoot;
    const androidRawDirectory = path.join(
      modConfig.modRequest.platformProjectRoot,
      "app",
      "src",
      "main",
      "res",
      "raw"
    );
    const adhanAssetsDirectory = path.join(
      projectRoot,
      "assets",
      "audio",
      "adhan-notifications"
    );

    fs.mkdirSync(androidRawDirectory, { recursive: true });
    for (const filename of fs.readdirSync(adhanAssetsDirectory)) {
      if (!filename.startsWith("adhan_full_") || !filename.endsWith(".mp3")) continue;
      fs.copyFileSync(
        path.join(adhanAssetsDirectory, filename),
        path.join(androidRawDirectory, filename)
      );
    }

    return modConfig;
  }]);
};
