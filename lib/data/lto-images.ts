/**
 * Approved manufacturer photography for the LTO pilot.
 *
 * Each asset was downloaded from the manufacturer product page recorded in
 * `sourcePage`, inspected against the part number printed on the cartridge or
 * pack, then normalised to a 1200 px white-background JPEG plus a 480 px
 * thumbnail. `checksum` is the SHA-256 of the published detail JPEG.
 */
export interface LtoImageAsset {
  key: string;
  mpn: string;
  brand: string;
  width: number;
  height: number;
  bytes: number;
  checksum: string;
  sourcePage: string;
  asset: string;
}

const LICENSE_NAME = "Manufacturer product photograph";

export const LTO_IMAGE_LICENSE = LICENSE_NAME;

export const LTO_IMAGES: LtoImageAsset[] = [
  {
    key: "hpe-q2079a",
    mpn: "Q2079A",
    brand: "HPE",
    width: 1200,
    height: 1200,
    bytes: 33638,
    checksum: "87eb1fc406ea0593ee8d18cd52e57ae521fee7b245a721081ad035b4791bec30",
    sourcePage: "https://buy.hpe.com/us/en/storage/storage-media/tape-media/lto-ultrium-cartridges/hpe-storage-lto-ultrium-cartridges/p/q2079a",
    asset: "hpedam/s00009669",
  },
  {
    key: "hpe-q2079w",
    mpn: "Q2079W",
    brand: "HPE",
    width: 1200,
    height: 1200,
    bytes: 34852,
    checksum: "9f4675ba212fcb478fae9457b1fefa63a5ac4603c2a22e4377c923f376a18206",
    sourcePage: "https://buy.hpe.com/us/en/storage/storage-media/tape-media/lto-ultrium-cartridges/hpe-storage-lto-ultrium-cartridges/p/q2079w",
    asset: "hpedam/s00009668",
  },
  {
    key: "hpe-q2078a",
    mpn: "Q2078A",
    brand: "HPE",
    width: 1200,
    height: 1200,
    bytes: 34682,
    checksum: "3960d57ad5414f6a232f968f9652acd75983973d30a8d45b3149cdf29dedfd28",
    sourcePage: "https://buy.hpe.com/us/en/storage/storage-media/tape-media/lto-ultrium-cartridges/hpe-storage-lto-ultrium-cartridges/p/q2078a",
    asset: "hpedam/s00005138",
  },
  {
    key: "hpe-q2078w",
    mpn: "Q2078W",
    brand: "HPE",
    width: 1200,
    height: 1200,
    bytes: 43595,
    checksum: "c5ceaa4796aa8df2777c2331fb698b95179586208992def954e74335dff0a430",
    sourcePage: "https://buy.hpe.com/us/en/storage/storage-media/tape-media/lto-ultrium-cartridges/hpe-storage-lto-ultrium-cartridges/p/q2078w",
    asset: "hpedam/s00005141",
  },
  {
    key: "hpe-q2080a",
    mpn: "Q2080A",
    brand: "HPE",
    width: 1200,
    height: 1200,
    bytes: 25658,
    checksum: "6f7b4f71073483a333077397bcce229d397ea78ee8de2b4bcdfb0a56f9d3b54e",
    sourcePage: "https://buy.hpe.com/us/en/storage/storage-media/tape-media/lto-ultrium-cartridges/hpe-storage-lto-ultrium-cartridges/p/q2080a",
    asset: "hpedam/s00014465",
  },
  {
    key: "hpe-q2080w",
    mpn: "Q2080W",
    brand: "HPE",
    width: 1200,
    height: 1200,
    bytes: 24421,
    checksum: "0b16e0a1825e9de54fabcf48fd3fd7aba4358806f03662432d67ddd039816103",
    sourcePage: "https://buy.hpe.com/us/en/storage/storage-media/tape-media/lto-ultrium-cartridges/hpe-storage-lto-ultrium-cartridges/p/q2080w",
    asset: "hpedam/s00014469",
  },
  {
    key: "hpe-c7977a",
    mpn: "C7977A",
    brand: "HPE",
    width: 1200,
    height: 1200,
    bytes: 24172,
    checksum: "ef98301366e40d5de99f0d793cb69f646c8994d7e18dd8ea85610ed305644b2b",
    sourcePage: "https://buy.hpe.com/us/en/storage/storage-media/tape-media/lto-ultrium-cartridges/hpe-storage-lto-ultrium-cartridges/p/c7977a",
    asset: "hpedam/s00003495",
  },
  {
    key: "hpe-c7977w",
    mpn: "C7977W",
    brand: "HPE",
    width: 1200,
    height: 1200,
    bytes: 25055,
    checksum: "20a94f056780975497dff53ea8933847e4909589c4ea06ff5bff8cc3863b4910",
    sourcePage: "https://buy.hpe.com/us/en/storage/storage-media/tape-media/lto-ultrium-cartridges/hpe-storage-lto-ultrium-cartridges/p/c7977w",
    asset: "hpedam/s00006330",
  },
  {
    key: "hpe-c7976w",
    mpn: "C7976W",
    brand: "HPE",
    width: 1200,
    height: 1200,
    bytes: 27359,
    checksum: "05396341f19b03f64edaf99a452b3505f57dfa32a1faf01a774a659898a2e775",
    sourcePage: "https://buy.hpe.com/us/en/storage/storage-media/tape-media/lto-ultrium-cartridges/hpe-storage-lto-ultrium-cartridges/p/c7976w",
    asset: "hpedam/s00010724",
  },
  {
    key: "hpe-c7976b",
    mpn: "C7976B",
    brand: "HPE",
    width: 1200,
    height: 1200,
    bytes: 29072,
    checksum: "47240be158f407c3c46b85078165f83f5706e81cdf732d7da1144f70bbe49063",
    sourcePage: "https://buy.hpe.com/us/en/storage/storage-media/tape-media/lto-ultrium-cartridges/hpe-storage-lto-ultrium-cartridges/p/c7976a",
    asset: "hpedam/s00004378",
  },
  {
    key: "hpe-q2017a",
    mpn: "Q2017A",
    brand: "HPE",
    width: 1200,
    height: 1200,
    bytes: 29222,
    checksum: "1aeee93ad7360a4665be900e803302519bba62f351db4e09fe4014d6a02575cb",
    sourcePage: "https://buy.hpe.com/us/en/storage/storage-media/tape-media/lto-ultrium-cartridges/hpe-storage-lto-ultrium-cartridges/p/q2017a",
    asset: "hpedam/s00009670",
  },
  {
    key: "hpe-q2018a",
    mpn: "Q2018A",
    brand: "HPE",
    width: 1200,
    height: 1200,
    bytes: 28985,
    checksum: "0c4231b3dd1e5af739e2cfb61d57591a1cc3ad9b7b71c9a5844e11b37aede34d",
    sourcePage: "https://buy.hpe.com/us/en/storage/storage-media/tape-media/lto-ultrium-cartridges/hpe-storage-lto-ultrium-cartridges/p/q2018a",
    asset: "hpedam/s00014471",
  },
  {
    key: "hpe-q2079ah",
    mpn: "Q2079AH",
    brand: "HPE",
    width: 1200,
    height: 1200,
    bytes: 50558,
    checksum: "65a53494db1b7c84bfc791737743628618b6d093b781432b431c8c891be4a687",
    sourcePage: "https://buy.hpe.com/us/en/storage/storage-media/tape-media/lto-ultrium-cartridges/hpe-storage-lto-ultrium-cartridges/p/q2079ah",
    asset: "hpedam/s00010717",
  },
  {
    key: "hpe-q2078ah",
    mpn: "Q2078AH",
    brand: "HPE",
    width: 1200,
    height: 1200,
    bytes: 48966,
    checksum: "bbd5b6c55a2bb82c223763a3c60e311821da256cd5881fc15477c933c2d74582",
    sourcePage: "https://buy.hpe.com/us/en/storage/storage-media/tape-media/lto-ultrium-cartridges/hpe-storage-lto-ultrium-cartridges/p/q2078ah",
    asset: "hpedam/s00010721",
  },
  {
    key: "hpe-c7977ah",
    mpn: "C7977AH",
    brand: "HPE",
    width: 1200,
    height: 1200,
    bytes: 44988,
    checksum: "83018cd16c0d73065b8f1791022ee46cf38dd64e720ead5543e38855f6c47ec9",
    sourcePage: "https://buy.hpe.com/us/en/storage/storage-media/tape-media/lto-ultrium-cartridges/hpe-storage-lto-ultrium-cartridges/p/c7977ah",
    asset: "hpedam/s00005570",
  },
  {
    key: "ibm-02xw568",
    mpn: "02XW568",
    brand: "IBM",
    width: 1200,
    height: 1200,
    bytes: 80164,
    checksum: "35d464378fdb3e2e68543f3814123ebf538267e71805fe674a9a8064a5443912",
    sourcePage: "https://www.ibm.com/products/lto-tape-media",
    asset: "/content/dam/worldwide-content/sys/cf/ul/g/0c/c1/lto9-tape-media.jpg",
  },
  {
    key: "ibm-01pl041",
    mpn: "01PL041",
    brand: "IBM",
    width: 1200,
    height: 1200,
    bytes: 81287,
    checksum: "2ce1378d45c02c13af6a533654a503707d7b4ea62f0bd00ebf37bd5d8097b0ee",
    sourcePage: "https://www.ibm.com/products/lto-tape-media",
    asset: "/content/dam/worldwide-content/sys/cf/en-us/g/b9/07/lto8-tape-media.png",
  },
  {
    key: "ibm-03pl170",
    mpn: "03PL170",
    brand: "IBM",
    width: 1200,
    height: 1200,
    bytes: 77802,
    checksum: "fd39c9c7d9a0df81ad47d229d25805783b0025d14e67721438eb8a5cddb3e446",
    sourcePage: "https://www.ibm.com/products/lto-tape-media",
    asset: "/content/dam/worldwide-content/sys/cf/ul/g/ee/c0/ibm-lto10.jpg",
  },
  {
    key: "fujifilm-lto10-30",
    mpn: "LTO FB UL-10 30.0T",
    brand: "Fujifilm",
    width: 1200,
    height: 1200,
    bytes: 53041,
    checksum: "0bd421e41d23e93ab751f586c0ebfc1b54d55b4cbd5b52676cfc3731ac5c9ae2",
    sourcePage: "https://www.fujifilm.com/uk/en/business/data-management/datastorage/ltotape",
    asset: "asset.fujifilm.com/www/uk/files/2025-06/LTO_hero_SP.jpg",
  },
  {
    key: "fujifilm-lto10-40",
    mpn: "LTO FB UL-10 40.0T",
    brand: "Fujifilm",
    width: 1200,
    height: 1200,
    bytes: 39085,
    checksum: "1a8fe47b20f18971b370a81c36524693f877d61f34312d46c47e0100cde35eff",
    sourcePage: "https://www.fujifilm.com/us/en/business/data-storage/data-storage-media/ltotape",
    asset: "asset.fujifilm.com/www/us/files/2026-02/thumb_ltotape_01.jpg",
  },
];

export function ltoImageForMpn(mpn: string): LtoImageAsset | undefined {
  const key = mpn.trim().toUpperCase();
  return LTO_IMAGES.find((image) => image.mpn.trim().toUpperCase() === key);
}
