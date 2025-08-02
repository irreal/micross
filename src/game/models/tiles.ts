export type Hint = number;

export type Hints = Hint[];

export type Tile = {
  state: "empty" | "filled" | "x";
};

export type Grid = {
  width: number;
  height: number;
  tiles: Tile[][];
  columnHints: Hints[];
  rowHints: Hints[];
};

export type Position = {
  x: number;
  y: number;
};
