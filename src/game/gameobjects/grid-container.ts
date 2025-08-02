import { Grid, Position, Hints } from "../models/tiles";

export class GridContainer extends Phaser.GameObjects.Container {
  private grid: Grid;
  private tileSize: number;
  private highlightPosition: Position = { x: 0, y: 0 };
  private highlight: Phaser.GameObjects.Image;
  private tileImages: Phaser.GameObjects.Image[][];
  private isDragging: boolean = false;
  private dragAction: "fill" | "clear" | "mark-x" | "clear-x" | null = null;
  private hintOffsetX: number = 0;
  private hintOffsetY: number = 0;

  constructor(scene: Phaser.Scene, grid: Grid, tileSize: number = 50) {
    super(scene, 0, 0);

    this.grid = grid;
    this.tileSize = tileSize;

    // Calculate space needed for hints
    this.calculateHintOffsets();

    // Initialize tile images array
    this.tileImages = [];
    for (let row = 0; row < this.grid.height; row++) {
      this.tileImages[row] = [];
    }

    this.createHints();
    this.createGrid();
    this.createGridLines();
    this.createHighlight();

    // Add this container to the scene
    scene.add.existing(this);
  }

  private calculateHintOffsets(): void {
    // Calculate maximum width needed for row hints
    let maxRowHintWidth = 0;
    for (const hints of this.grid.rowHints) {
      const hintWidth = hints.length * 20 + (hints.length - 1) * 5; // 20px per hint + 5px spacing
      maxRowHintWidth = Math.max(maxRowHintWidth, hintWidth);
    }
    this.hintOffsetX = maxRowHintWidth + 10; // Extra padding

    // Calculate maximum height needed for column hints
    let maxColumnHintHeight = 0;
    for (const hints of this.grid.columnHints) {
      const hintHeight = hints.length * 20 + (hints.length - 1) * 5; // 20px per hint + 5px spacing
      maxColumnHintHeight = Math.max(maxColumnHintHeight, hintHeight);
    }
    this.hintOffsetY = maxColumnHintHeight + 10; // Extra padding
  }

  private createHints(): void {
    // Create row hints (on the left)
    for (let row = 0; row < this.grid.height; row++) {
      const hints = this.grid.rowHints[row];
      const y = this.hintOffsetY + row * this.tileSize;

      for (let i = 0; i < hints.length; i++) {
        const hint = hints[i];
        const x = this.hintOffsetX - 45 - (hints.length - 1 - i) * 25; // Right-align the hints

        const hintText = this.scene.add.text(x, y, hint.toString(), {
          fontSize: "16px",
          color: "#ffffff",
          fontFamily: "Arial",
        });
        hintText.setOrigin(0.5, 0.5);
        this.add(hintText);
      }
    }

    // Create column hints (on the top)
    for (let col = 0; col < this.grid.width; col++) {
      const hints = this.grid.columnHints[col];
      const x = this.hintOffsetX + col * this.tileSize;

      for (let i = 0; i < hints.length; i++) {
        const hint = hints[i];
        const y = this.hintOffsetY - 45 - (hints.length - 1 - i) * 25; // Bottom-align the hints

        const hintText = this.scene.add.text(x, y, hint.toString(), {
          fontSize: "16px",
          color: "#ffffff",
          fontFamily: "Arial",
        });
        hintText.setOrigin(0.5, 0.5);
        this.add(hintText);
      }
    }
  }

  private createGrid(): void {
    for (let row = 0; row < this.grid.height; row++) {
      for (let col = 0; col < this.grid.width; col++) {
        const tile = this.grid.tiles[row][col];
        const x = this.hintOffsetX + col * this.tileSize;
        const y = this.hintOffsetY + row * this.tileSize;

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

        const tileSprite = this.scene.add.image(x, y, textureKey);
        this.add(tileSprite);
        this.tileImages[row][col] = tileSprite;
      }
    }
  }

  private createGridLines(): void {
    const graphics = this.scene.add.graphics();

    // Set line style before drawing
    graphics.lineStyle(10, 0xff00ff, 0.8);

    // Draw vertical lines every 5 columns (except first and last edges)
    for (let col = 5; col < this.grid.width; col += 5) {
      const x = this.hintOffsetX + col * this.tileSize - this.tileSize / 2;
      const startY = this.hintOffsetY - this.tileSize / 2;
      const endY =
        this.hintOffsetY + this.grid.height * this.tileSize - this.tileSize / 2;

      graphics.lineBetween(x, startY, x, endY);
    }

    // Draw horizontal lines every 5 rows (except first and last edges)
    for (let row = 5; row < this.grid.height; row += 5) {
      const y = this.hintOffsetY + row * this.tileSize - this.tileSize / 2;
      const startX = this.hintOffsetX - this.tileSize / 2;
      const endX =
        this.hintOffsetX + this.grid.width * this.tileSize - this.tileSize / 2;

      graphics.lineBetween(startX, y, endX, y);
    }

    this.add(graphics);
  }

  private createHighlight(): void {
    this.highlight = this.scene.add.image(0, 0, "highlight");
    this.add(this.highlight);
    this.highlight.setPosition(
      this.hintOffsetX + this.highlightPosition.x * this.tileSize,
      this.hintOffsetY + this.highlightPosition.y * this.tileSize
    );
    this.highlight.setAlpha(0.5);
  }

  public moveHighlight(deltaX: number, deltaY: number): boolean {
    const newX = this.highlightPosition.x + deltaX;
    const newY = this.highlightPosition.y + deltaY;

    // Keep highlight within grid bounds
    if (
      newX >= 0 &&
      newX < this.grid.width &&
      newY >= 0 &&
      newY < this.grid.height
    ) {
      this.highlightPosition.x = newX;
      this.highlightPosition.y = newY;

      this.highlight.setPosition(
        this.hintOffsetX + this.highlightPosition.x * this.tileSize,
        this.hintOffsetY + this.highlightPosition.y * this.tileSize
      );

      // Apply drag action if currently dragging
      if (this.isDragging && this.dragAction) {
        this.applyDragAction();
      }

      return true;
    }
    return false;
  }

  public startDragAction(): void {
    const currentTile =
      this.grid.tiles[this.highlightPosition.y][this.highlightPosition.x];

    // Determine what action to perform based on current tile state
    if (currentTile.state === "empty") {
      this.dragAction = "fill";
    } else if (currentTile.state === "filled") {
      this.dragAction = "clear";
    }

    this.isDragging = true;
    this.applyDragAction();
  }

  public startMarkAction(): void {
    const currentTile =
      this.grid.tiles[this.highlightPosition.y][this.highlightPosition.x];

    // Determine what action to perform based on current tile state
    if (currentTile.state === "empty") {
      this.dragAction = "mark-x";
    } else if (currentTile.state === "x") {
      this.dragAction = "clear-x";
    }

    this.isDragging = true;
    this.applyDragAction();
  }

  public stopDragAction(): void {
    this.isDragging = false;
    this.dragAction = null;
  }

  private applyDragAction(): void {
    if (!this.dragAction) return;

    const currentTile =
      this.grid.tiles[this.highlightPosition.y][this.highlightPosition.x];
    const tileImage =
      this.tileImages[this.highlightPosition.y][this.highlightPosition.x];

    switch (this.dragAction) {
      case "fill":
        if (currentTile.state === "empty") {
          currentTile.state = "filled";
          tileImage.setTexture("tile-filled");
        }
        break;
      case "clear":
        if (currentTile.state === "filled") {
          currentTile.state = "empty";
          tileImage.setTexture("tile");
        }
        break;
      case "mark-x":
        if (currentTile.state === "empty") {
          currentTile.state = "x";
          tileImage.setTexture("tile-x");
        }
        break;
      case "clear-x":
        if (currentTile.state === "x") {
          currentTile.state = "empty";
          tileImage.setTexture("tile");
        }
        break;
    }
  }

  public toggleCurrentTile(): void {
    const currentTile =
      this.grid.tiles[this.highlightPosition.y][this.highlightPosition.x];
    const tileImage =
      this.tileImages[this.highlightPosition.y][this.highlightPosition.x];

    // Toggle between empty and filled
    if (currentTile.state === "empty") {
      currentTile.state = "filled";
      tileImage.setTexture("tile-filled");
    } else if (currentTile.state === "filled") {
      currentTile.state = "empty";
      tileImage.setTexture("tile");
    }
  }

  public getGridState() {
    return this.grid.tiles.map((row) =>
      row.map((tile) => ({ state: tile.state }))
    );
  }

  public setGridState(
    tileStates: { state: "empty" | "filled" | "x" }[][]
  ): void {
    // Restore the grid state
    for (let row = 0; row < this.grid.height; row++) {
      for (let col = 0; col < this.grid.width; col++) {
        if (tileStates[row] && tileStates[row][col]) {
          const savedTile = tileStates[row][col];
          const currentTile = this.grid.tiles[row][col];
          const tileImage = this.tileImages[row][col];

          // Update tile state
          currentTile.state = savedTile.state;

          // Update visual texture
          let textureKey: string;
          switch (currentTile.state) {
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
          tileImage.setTexture(textureKey);
        }
      }
    }
  }

  public center(centerX: number, centerY: number): void {
    // Account for hint space when centering
    const totalWidth = this.hintOffsetX + this.grid.width * this.tileSize;
    const totalHeight = this.hintOffsetY + this.grid.height * this.tileSize;

    this.setPosition(centerX - totalWidth / 2, centerY - totalHeight / 2);
  }

  public getGrid(): Grid {
    return this.grid;
  }

  public getHighlightPosition(): Position {
    return { ...this.highlightPosition };
  }
}
