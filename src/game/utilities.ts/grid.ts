import { Grid } from "../models/tiles";

export function createGridContainer(
  scene: Phaser.Scene,
  grid: Grid,
  tileSize: number = 50
): Phaser.GameObjects.Container {
  const container = scene.add.container(0, 0);

  for (let row = 0; row < grid.height; row++) {
    for (let col = 0; col < grid.width; col++) {
      const tile = grid.tiles[row][col];
      const x = col * tileSize;
      const y = row * tileSize;

      let textureKey: string;
      switch (tile.state) {
        case "filled":
          textureKey = "tile-filled";
          break;
        case "x":
          textureKey = "tile-x";
          break;
        default:
          textureKey = "tile";
          break;
      }

      const tileSprite = scene.add.image(x, y, textureKey);
      container.add(tileSprite);
    }
  }

  return container;
}
