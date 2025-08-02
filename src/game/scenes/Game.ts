import { Scene } from "phaser";
import { Grid, Tile } from "../models/tiles";
import { GridContainer } from "../gameobjects/grid-container";
import sampleLevel from "../../levels/sample.json";

export class Game extends Scene {
  camera: Phaser.Cameras.Scene2D.Camera;
  background: Phaser.GameObjects.Image;
  msg_text: Phaser.GameObjects.Text;
  gridContainer: GridContainer;
  private keysPressed: Set<string> = new Set();
  private savedStatePreviews: GridContainer[] = [];

  constructor() {
    super("Game");
  }

  create() {
    this.camera = this.cameras.main;
    this.camera.setBackgroundColor(0x2d3748);

    // Create a sample 10x10 grid with a pattern
    const sampleGrid: Grid = {
      width: 10,
      height: 10,
      tiles: this.createSampleTiles(),
      columnHints: sampleLevel.columns,
      rowHints: sampleLevel.rows,
    };

    // Create and center the grid container
    this.gridContainer = new GridContainer(this, sampleGrid, 50);
    this.gridContainer.center(
      this.cameras.main.centerX,
      this.cameras.main.centerY
    );

    // Add keyboard controls for both keydown and keyup
    this.input.keyboard?.on("keydown", this.handleKeyDown, this);
    this.input.keyboard?.on("keyup", this.handleKeyUp, this);

    // Create initial previews
    this.createSavedStatePreviews();
  }

  private handleKeyDown(event: KeyboardEvent) {
    switch (event.code) {
      case "ArrowUp":
        this.gridContainer.moveHighlight(0, -1);
        break;
      case "ArrowDown":
        this.gridContainer.moveHighlight(0, 1);
        break;
      case "ArrowLeft":
        this.gridContainer.moveHighlight(-1, 0);
        break;
      case "ArrowRight":
        this.gridContainer.moveHighlight(1, 0);
        break;
      case "Space":
        // Prevent repeated space key events while held
        if (this.keysPressed.has(event.code)) {
          return;
        }
        this.keysPressed.add(event.code);
        this.gridContainer.startDragAction();
        break;
      case "ShiftLeft":
      case "ShiftRight":
        // Prevent repeated shift key events while held
        if (this.keysPressed.has("Shift")) {
          return;
        }
        this.keysPressed.add("Shift");
        this.gridContainer.startMarkAction();
        break;
      case "KeyS":
        this.saveGridState();
        break;
      case "KeyL":
        this.loadGridState();
        break;
    }
  }

  private handleKeyUp(event: KeyboardEvent) {
    this.keysPressed.delete(event.code);

    switch (event.code) {
      case "Space":
        this.gridContainer.stopDragAction();
        break;
      case "ShiftLeft":
      case "ShiftRight":
        this.keysPressed.delete("Shift");
        this.gridContainer.stopDragAction();
        break;
    }
  }

  private saveGridState(): void {
    const STORAGE_KEY = "picross-saved-states";

    // Get current grid state from container
    const currentState = this.gridContainer.getGridState();

    // Create save entry with timestamp
    const gridState = {
      timestamp: Date.now(),
      tiles: currentState,
    };

    // Get existing saved states or initialize empty array
    let savedStates: any[] = [];
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        savedStates = JSON.parse(stored);
      }
    } catch (error) {
      console.warn("Failed to parse saved states from localStorage:", error);
      savedStates = [];
    }

    // Add new state to the array
    savedStates.push(gridState);

    // Save back to localStorage
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedStates));
      console.log("Grid state saved successfully");

      // Update previews after saving
      this.createSavedStatePreviews();
    } catch (error) {
      console.error("Failed to save grid state:", error);
    }
  }

  private loadGridState(stateIndex?: number): void {
    const STORAGE_KEY = "picross-saved-states";

    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) {
        console.log("No saved states found");
        return;
      }

      const savedStates = JSON.parse(stored);
      if (!Array.isArray(savedStates) || savedStates.length === 0) {
        console.log("No saved states available");
        return;
      }

      // Get the specified state or the latest state (last in array)
      const targetState =
        stateIndex !== undefined
          ? savedStates[stateIndex]
          : savedStates[savedStates.length - 1];

      if (!targetState) {
        console.log("Invalid state index");
        return;
      }

      // Apply the loaded state to the grid container
      this.gridContainer.setGridState(targetState.tiles);

      console.log("Grid state loaded successfully");
    } catch (error) {
      console.error("Failed to load grid state:", error);
    }
  }

  private createSavedStatePreviews(): void {
    const STORAGE_KEY = "picross-saved-states";

    // Clear existing previews
    this.savedStatePreviews.forEach((preview) => preview.destroy());
    this.savedStatePreviews = [];

    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) return;

      const savedStates = JSON.parse(stored);
      if (!Array.isArray(savedStates) || savedStates.length === 0) return;

      // Create previews for each saved state
      savedStates.forEach((savedState, index) => {
        // Create a grid with the saved state
        const previewGrid: Grid = {
          width: 10,
          height: 10,
          tiles: this.createSampleTiles(), // Start with empty tiles
          columnHints: sampleLevel.columns,
          rowHints: sampleLevel.rows,
        };

        // Apply the saved tile states
        for (let row = 0; row < previewGrid.height; row++) {
          for (let col = 0; col < previewGrid.width; col++) {
            if (savedState.tiles[row] && savedState.tiles[row][col]) {
              previewGrid.tiles[row][col].state =
                savedState.tiles[row][col].state;
            }
          }
        }

        // Create preview container with smaller tile size
        const preview = new GridContainer(this, previewGrid, 50);
        preview.setScale(0.3);

        // Position previews horizontally at the top
        const previewWidth = 200; // Approximate width after scaling
        const startX = 50 + index * (previewWidth + 10);
        preview.setPosition(startX, 50);

        // Make preview interactive - try simpler approach first
        preview.setInteractive(
          new Phaser.Geom.Rectangle(0, 0, 200, 200),
          Phaser.Geom.Rectangle.Contains
        );

        // Add click handler
        preview.on("pointerdown", () => {
          console.log(`Clicked preview ${index}`);
          this.loadGridState(index);
        });

        // Add hover effects
        preview.on("pointerover", () => {
          console.log(`Hover over preview ${index}`);
          preview.setAlpha(0.8);
        });

        preview.on("pointerout", () => {
          console.log(`Hover out preview ${index}`);
          preview.setAlpha(1.0);
        });

        this.savedStatePreviews.push(preview);
      });
    } catch (error) {
      console.error("Failed to create saved state previews:", error);
    }
  }

  private createSampleTiles(): Tile[][] {
    const tiles: Tile[][] = [];

    for (let row = 0; row < 10; row++) {
      tiles[row] = [];
      for (let col = 0; col < 10; col++) {
        tiles[row][col] = { state: "empty" };
      }
    }

    return tiles;
  }
}
