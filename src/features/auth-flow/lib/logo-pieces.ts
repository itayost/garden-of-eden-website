/**
 * The logo cut into pieces for the opening: nine leaves, the hand and trunk,
 * then the wordmark. Points are in the 320 x 358 logo box, as in the mockup;
 * each piece shows the same logo image clipped to its polygon.
 */
const LOGO_W = 320;
const LOGO_H = 358;

const PIECES: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  [[143, 19], [172, 17], [176, 53], [157, 75], [143, 63]],
  [[70, 70], [99, 67], [111, 82], [112, 104], [90, 102], [73, 91]],
  [[109, 47], [146, 55], [159, 93], [156, 125], [133, 112], [109, 92]],
  [[174, 45], [192, 43], [206, 65], [204, 104], [171, 131], [157, 124], [158, 83]],
  [[211, 73], [244, 65], [244, 87], [230, 102], [203, 107], [207, 88]],
  [[69, 114], [91, 100], [112, 103], [139, 116], [147, 133], [130, 140], [102, 141], [81, 132]],
  [[186, 115], [204, 105], [235, 103], [252, 110], [259, 130], [222, 144], [193, 144], [179, 139]],
  [[90, 151], [107, 144], [127, 141], [141, 145], [131, 164], [107, 175], [92, 174]],
  [[190, 144], [215, 146], [226, 157], [231, 173], [213, 176], [198, 168], [187, 151]],
  [[137, 127], [151, 118], [165, 121], [178, 126], [188, 129], [173, 165], [177, 214], [153, 212], [151, 178], [147, 158]],
  [[55, 218], [265, 218], [265, 336], [55, 336]],
];

/** How many of the pieces are leaves (they fly in on curved paths). */
export const LEAF_COUNT = 9;

export const LOGO_PIECE_CLIPS: readonly string[] = PIECES.map(
  (points) =>
    `polygon(${points
      .map(([x, y]) => `${Math.round((x / LOGO_W) * 10000) / 100}% ${Math.round((y / LOGO_H) * 10000) / 100}%`)
      .join(",")})`,
);
