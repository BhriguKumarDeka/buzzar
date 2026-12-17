import { Game } from './core/Game.js';
import { UIManager } from './ui/UIManager.js';

const canvas = document.getElementById('game-canvas');
const ui = new UIManager();
const game = new Game(canvas, ui);

ui.bindTouchControls(game.input);
game.init();
