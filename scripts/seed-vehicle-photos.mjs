import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const outputDir = path.join(projectRoot, "public", "vehicles");
const force = process.argv.includes("--force");
const refreshUsed = process.argv.includes("--refresh-used");
const noResize = process.argv.includes("--no-resize");

function readNumberArg(name, fallback) {
  const prefix = `--${name}=`;
  const value = process.argv
    .find((arg) => arg.startsWith(prefix))
    ?.slice(prefix.length);
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

const maxRetries = Math.min(readNumberArg("retries", 4), 8);
const delayBetweenAssetsMs = readNumberArg("delay", 3000);
const requestTimeoutMs = 45_000;
const userAgent =
  "CustomerShowroomPhotoSeeder/1.5 (vehicle catalog used-photo refresh)";

const assets = [
  {
    sku: "EV-ATTO3",
    filename: "EV-ATTO3.jpg",
    url: "https://media.karousell.com/media/photos/products/2026/4/20/2025_byd_atto_3_premium_electr_1776652693_b34733ba_progressive",
    title: "2025 BYD Atto 3 Premium Electric - used listing photo",
    author: "Carousell private seller",
    license: "Third-party listing photo; reuse permission not verified",
    sourcePage:
      "https://www.carousell.ph/p/2025-byd-atto-3-premium-electric-1433227101/",
    angle: "Front view, dealership/residential lot",
    refresh: true,
    note: "Used-listing photo of the same Atto 3 generation and Premium trim; photographed in 2025 rather than the catalog year.",
  },
  {
    sku: "CAR-RANGER",
    filename: "CAR-RANGER.jpg",
    url: "https://imgcdnused.carbay.com/PH/car_image/42025/1747629922425.jpeg",
    title: "2018 Ford Ranger XLS 2.0L Turbo used listing photo",
    author: "Carmudi / seller listing",
    license: "Third-party listing photo; reuse permission not verified",
    sourcePage:
      "https://www.carmudi.com.ph/used-cars/ford/ranger/2-0l-turbo-xls-4x2-mt-51209/",
    angle: "Front three-quarter, residential driveway",
    refresh: true,
    note: "Used 2018 Ranger photo; listing variant is XLS, not XLT, but shares the same PX-generation body. Use as a visual reference only.",
  },
  {
    sku: "CAR-HILUX",
    filename: "CAR-HILUX.jpg",
    url: "https://img.philtoyota.com/2022/02/15/b7995faa-0852.jpg",
    title: "2018 Toyota Hilux 2.4 G A/T used listing photo",
    author: "PhilToyota seller listing",
    license: "Third-party listing photo; reuse permission not verified",
    sourcePage:
      "https://philtoyota.com/toyota-hilux-for-sale-in-pasig/black-2018-for-sale-in-automatic-aid61133",
    angle: "Front three-quarter, residential driveway",
    refresh: true,
    note: "Used 2018 Hilux G automatic listing photo; same GUN125 generation and 2.4 G trim family.",
  },
  {
    sku: "MC-ADV",
    filename: "MC-ADV.jpg",
    url: "https://media.karousell.com/media/photos/products/2023/6/22/honda_adv160_2023_1687396496_24f67b0a_progressive.jpg",
    title: "2023 Honda ADV160 used listing photo",
    author: "Carousell private seller",
    license: "Third-party listing photo; reuse permission not verified",
    sourcePage: "https://www.carousell.ph/p/honda-adv160-2023-1238793682/",
    angle: "Side three-quarter, residential lane",
    refresh: true,
    note: "Used 2023 ADV160 photo; same model family and body generation as the 2022 catalog unit.",
  },
  {
    sku: "MC-CLICK",
    filename: "MC-CLICK.jpg",
    url: "https://media.karousell.com/media/photos/products/2021/9/19/2021_honda_click_125i_1632054101_a0986a58_progressive.jpg",
    title: "2021 Honda Click 125i used listing photo",
    author: "Carousell private seller",
    license: "Third-party listing photo; reuse permission not verified",
    sourcePage: "https://www.carousell.ph/p/2021-honda-click-125i-1114672592/",
    angle: "Side view, residential driveway",
    refresh: true,
    note: "Exact 2021 Honda Click 125i used listing photo.",
  },
  {
    sku: "CAR-CITY",
    filename: "CAR-CITY.jpg",
    url: "https://imgcdnused.carbay.com/PH/car_image/72023/1693218233082.jpeg",
    title: "2017 Honda City 1.5 E CVT used listing photo",
    author: "Carmudi / seller listing",
    license: "Third-party listing photo; reuse permission not verified",
    sourcePage:
      "https://www.carmudi.com.ph/used-cars/honda/city-2014-2022/1-5-e-cvt-46841/",
    angle: "Front view, open outdoor setting",
    refresh: true,
    note: "Exact 2017 Honda City 1.5 E CVT used listing photo.",
  },
  {
    sku: "EV-MG4",
    filename: "EV-MG4.jpg",
    url: "https://static.piscapisca.pt/custom/companies/company_3Ny/stand_4eY/f5d4be40-0d8b-11f1-a6ef-7b6ab9321e06/mg-mg4-2023-eletrico-200cc-20260219121025313.jpg",
    title: "2023 MG4 Luxury Electric used listing photo",
    author: "Pisca Pisca seller listing",
    license: "Third-party listing photo; reuse permission not verified",
    sourcePage: "https://www.piscapisca.pt/carros/usados/mg-mg4-eletrico/YPb0W",
    angle: "Rear three-quarter, dealership showroom",
    refresh: true,
    note: "Used 2023 MG4 Luxury photo from a Portuguese listing; same model and trim, but not a Philippine-market unit.",
  },
  {
    sku: "CAR-MIRAGE",
    filename: "CAR-MIRAGE.jpg",
    url: "https://imgcdnused.carbay.com/PH/car_image/02026/1767691816106.jpeg",
    title: "2017 Mitsubishi Mirage G4 GLX CVT used listing photo",
    author: "Carmudi / seller listing",
    license: "Third-party listing photo; reuse permission not verified",
    sourcePage:
      "https://www.carmudi.com.ph/used-cars/mitsubishi/mirage-g4/glx-cvt-52303/",
    angle: "Front three-quarter, residential garage",
    refresh: true,
    note: "Exact 2017 Mirage G4 body style used listing photo; GLX trim.",
  },
  {
    sku: "CAR-XPANDER",
    filename: "CAR-XPANDER.jpg",
    url: "https://automart-dev.sgp1.digitaloceanspaces.com/acuv745/used-Mitsubishi-Xpander-acuv745-325512.jpg",
    title: "2020 Mitsubishi Xpander GLS used listing photo",
    author: "Automart.ph seller listing",
    license: "Third-party listing photo; reuse permission not verified",
    sourcePage:
      "https://automart.ph/used-cars/used-mitsubishi-xpander-2020/acuv745",
    angle: "Straight-on front view, used-car showroom",
    refresh: true,
    note: "Used 2020 Mitsubishi Xpander GLS 1.5 listing photo.",
  },
  {
    sku: "CAR-INNOVA",
    filename: "CAR-INNOVA.jpg",
    url: "https://www.philmotors.com/Philippines/used-cars/2017-Toyota-Innova-E-142-4620560_1.jpg",
    title: "2017 Toyota Innova E used listing photo",
    author: "Philmotors private seller / dealer listing",
    license: "Third-party listing photo; reuse permission not verified",
    sourcePage: "https://www.philmotors.com/Toyota-Innova-E-82496",
    angle: "Front three-quarter, dealership lot",
    refresh: true,
    note: "2017 Toyota Innova E used listing photo; exact trim/year match.",
  },
  {
    sku: "CAR-ERTIGA",
    filename: "CAR-ERTIGA.jpg",
    url: "https://www.philmotors.com/Philippines/used-cars/2019-Suzuki-ertiga-private-7928005_1.jpg",
    title: "2019 Suzuki Ertiga used listing photo",
    author: "Philmotors private seller listing",
    license: "Third-party listing photo; reuse permission not verified",
    sourcePage: "https://www.philmotors.com/Suzuki-ertiga-82876",
    angle: "Front three-quarter, gravel dealership lot",
    refresh: true,
    note: "Used 2019 Suzuki Ertiga photo; same generation as the catalog Ertiga GL.",
  },
  {
    sku: "CAR-VIOS",
    filename: "CAR-VIOS.jpg",
    url: "https://www.philmotors.com/image/2017-Toyota-Vios-1.3-E-private-4541867_1.jpg",
    title: "2017 Toyota Vios 1.3 E used listing photo",
    author: "Philmotors private seller listing",
    license: "Third-party listing photo; reuse permission not verified",
    sourcePage: "https://www.philmotors/Toyota-Vios-1.3-E-83356",
    angle: "Front three-quarter, suburban street",
    refresh: true,
    note: "Exact 2017 Toyota Vios 1.3 E used listing photo.",
  },
  {
    sku: "CAR-WIGO",
    filename: "CAR-WIGO.jpg",
    url: "https://media.karousell.com/media/photos/products/2024/8/5/toyota_wigo_1722863817_1b74ab39.jpg",
    title: "2017 Toyota Wigo 1.0 G used listing photo",
    author: "Carousell private seller",
    license: "Third-party listing photo; reuse permission not verified",
    sourcePage: "https://www.carousell.ph/p/toyota-wigo-1318389586/",
    angle: "Straight-on front view, outdoor parking area",
    refresh: true,
    note: "Used 2017 Toyota Wigo 1.0 G listing photo.",
  },
  {
    sku: "MC-NMAX",
    filename: "MC-NMAX.jpg",
    url: "https://www.philmotors.com/image/2021-Yamaha-Nmax-private-1761271_3.jpg",
    title: "2021 Yamaha NMAX used listing photo",
    author: "Philmotors private seller listing",
    license: "Third-party listing photo; reuse permission not verified",
    sourcePage: "https://www.philmotors/Yamaha-Nmax-83696",
    angle: "Front three-quarter, home garage",
    refresh: true,
    note: "Exact 2021 Yamaha NMAX used listing photo; matte green finish and gold wheels.",
  },
  {
    sku: "MC-RAIDER",
    filename: "MC-RAIDER.jpg",
    url: "https://media.karousell.com/media/photos/products/2023/4/17/suzuki_raider_reborn_2019_1681726991_cd61e948.jpg",
    title: "2019 Suzuki Raider Reborn 150 used listing photo",
    author: "Carousell private seller",
    license: "Third-party listing photo; reuse permission not verified",
    sourcePage:
      "https://www.carousell.ph/p/suzuki-raider-reborn-2019-1227169608/",
    angle: "Full side profile, residential wall",
    refresh: true,
    note: "Used 2019 Raider Reborn 150 photo; same Raider R150 family, with aftermarket styling.",
  },
  {
    sku: "MC-TMX",
    filename: "MC-TMX.jpg",
    url: "https://www.juantambayan.com/oc-content/uploads/2718/1013896.jpg",
    title: "2016 Honda TMX 125 Alpha used listing photo",
    author: "Juantambayan / Automobili.co seller listing",
    license: "Third-party listing photo; reuse permission not verified",
    sourcePage:
      "https://www.juantambayan.com/vehicles/motorcycles/2016-honda-tmx-125-alpha-black-mt-gas-jtid271805",
    angle: "Straight-on front view, dealership showroom",
    refresh: true,
    note: "Exact TMX 125 Alpha used dealership listing photo; older 2016 example, matching the model family.",
  },
  {
    sku: "MC-MIO",
    filename: "MC-MIO.jpg",
    url: "https://media.karousell.com/media/photos/products/2023/9/2/mio_sporty_2018_1693648952_92d6a3d3_progressive.jpg",
    title: "2018 Yamaha Mio Sporty used listing photo",
    author: "Carousell private seller",
    license: "Third-party listing photo; reuse permission not verified",
    sourcePage: "https://www.carousell.ph/p/mio-sporty-2018-1252494880/",
    angle: "Front three-quarter, residential lane",
    refresh: true,
    note: "Exact 2018 Yamaha Mio Sporty used listing photo; black unit with blue wheel accents.",
  },
  {
    sku: "CAR-FORTUNER",
    filename: "CAR-FORTUNER.jpg",
    url: "https://www.philmotors.com/image/2018-Toyota-Fortuner-2.4-G-A/T-private-53649_2.jpg",
    title: "2018 Toyota Fortuner 2.4 G A/T used listing photo",
    author: "Philmotors private seller listing",
    license: "Third-party listing photo; reuse permission not verified",
    sourcePage: "https://www.philmotors/Toyota-Fortuner-2.4-G-A-T-84695",
    angle: "Straight-on front view, outdoor parking lot",
    refresh: true,
    note: "Exact 2018 Toyota Fortuner 2.4 G A/T used listing photo.",
  },
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function getRetryAfterMs(response) {
  const value = response.headers.get("retry-after");
  if (!value) return 0;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const dateMs = Date.parse(value);
  return Number.isFinite(dateMs) ? Math.max(0, dateMs - Date.now()) : 0;
}

function getDownloadUrl(asset) {
  const url = new URL(asset.url);
  if (
    !noResize &&
    url.hostname === "commons.wikimedia.org" &&
    url.pathname.includes("/Special:FilePath/")
  ) {
    url.searchParams.set("width", "1600");
  }
  return url.toString();
}

function retryDelayMs(attempt, retryAfterMs = 0) {
  const exponential = Math.min(8_000 * 2 ** attempt, 90_000);
  const jitter = Math.floor(Math.random() * 1_500);
  return Math.max(exponential + jitter, retryAfterMs);
}

async function downloadAsset(asset) {
  const downloadUrl = getDownloadUrl(asset);
  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(downloadUrl, {
        redirect: "follow",
        headers: {
          "User-Agent": userAgent,
          Accept: "image/jpeg,image/png,image/*,*/*;q=0.8",
        },
        signal: AbortSignal.timeout(requestTimeoutMs),
      });

      if (!response.ok) {
        const error = new Error(`HTTP ${response.status}`);
        error.retryAfterMs = getRetryAfterMs(response);
        error.retryable =
          response.status === 429 ||
          [408, 425, 500, 502, 503, 504].includes(response.status);
        throw error;
      }

      const contentType = response.headers.get("content-type") ?? "";
      if (!contentType.toLowerCase().startsWith("image/")) {
        throw new Error(
          `Unexpected content type: ${contentType || "(missing)"}`,
        );
      }

      const bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length < 10_000)
        throw new Error(`Image response too small (${bytes.length} bytes)`);

      return bytes;
    } catch (error) {
      lastError = error;
      const retryable =
        error.retryable ??
        (error.name === "TimeoutError" ||
          error.name === "AbortError" ||
          error.cause?.code === "ECONNRESET");
      if (!retryable || attempt >= maxRetries) break;

      const waitMs = retryDelayMs(attempt, error.retryAfterMs ?? 0);
      console.warn(
        `  Retry ${attempt + 1}/${maxRetries} for ${asset.filename} after ${Math.ceil(waitMs / 1000)}s (${error.message})`,
      );
      await sleep(waitMs);
    }
  }

  throw lastError ?? new Error("Download failed for an unknown reason");
}

await fs.mkdir(outputDir, { recursive: true });
const refreshMarkerPath = path.join(outputDir, ".used-photo-refresh-v8.json");
let refreshedSkus = new Set();
try {
  const marker = JSON.parse(await fs.readFile(refreshMarkerPath, "utf8"));
  refreshedSkus = new Set(
    Array.isArray(marker.refreshedSkus) ? marker.refreshedSkus : [],
  );
} catch (error) {
  if (error.code !== "ENOENT" && !(error instanceof SyntaxError)) throw error;
}
let downloaded = 0;
let skipped = 0;
let failed = 0;

console.log(
  `Customer showroom photo seeder | ${assets.length} configured sources`,
);
console.log(
  `Retries per image: ${maxRetries} | Delay between images: ${delayBetweenAssetsMs}ms`,
);
if (refreshUsed)
  console.log(
    "Used-photo refresh enabled: replacing each configured photo once; completed SKUs are recorded so reruns skip them.",
  );
if (noResize)
  console.log("Original full-resolution downloads enabled (--no-resize).");
else
  console.log(
    "Wikimedia images will be requested at up to 1600px wide to reduce file size.",
  );

for (let index = 0; index < assets.length; index++) {
  const asset = assets[index];
  const destination = path.join(outputDir, asset.filename);
  const temporaryDestination = `${destination}.part`;

  const shouldRefreshThisAsset =
    refreshUsed &&
    asset.refresh === true &&
    (!refreshedSkus.has(asset.sku) || force);

  if (!force && !shouldRefreshThisAsset) {
    try {
      const stat = await fs.stat(destination);
      if (stat.isFile() && stat.size >= 10_000) {
        console.log(`SKIP existing: ${asset.filename}`);
        skipped++;
        if (index < assets.length - 1) await sleep(delayBetweenAssetsMs);
        continue;
      }
      console.log(`REPLACE invalid/empty file: ${asset.filename}`);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }

  try {
    console.log(
      `${shouldRefreshThisAsset ? "Refreshing" : "Downloading"} ${asset.filename} (${asset.sku})${asset.angle ? ` (${asset.angle})` : ""}...`,
    );
    const bytes = await downloadAsset(asset);
    await fs.writeFile(temporaryDestination, bytes);
    await fs.rename(temporaryDestination, destination);
    if (shouldRefreshThisAsset) {
      refreshedSkus.add(asset.sku);
      await fs.writeFile(
        refreshMarkerPath,
        JSON.stringify(
          { version: 8, refreshedSkus: [...refreshedSkus] },
          null,
          2,
        ),
      );
    }
    console.log(
      `DOWNLOADED ${asset.filename} (${(bytes.length / 1024 / 1024).toFixed(2)} MB)`,
    );
    downloaded++;
  } catch (error) {
    await fs.rm(temporaryDestination, { force: true }).catch(() => {});
    console.error(`FAILED ${asset.filename}: ${error.message}`);
    failed++;
  }

  if (index < assets.length - 1) await sleep(delayBetweenAssetsMs);
}

console.log(
  `\nDone. Downloaded: ${downloaded}; already present: ${skipped}; failed: ${failed}.`,
);
console.log(
  "All 18 catalog SKUs have a configured used-photo source. Check the asset notes for model-year/trim caveats.",
);
console.log(
  "Photo rights: third-party listing images are not confirmed reusable; obtain permission before public commercial use.",
);
if (failed > 0) {
  console.log(
    "You can run the same command again later; successful files will be skipped.",
  );
  process.exitCode = 1;
}
