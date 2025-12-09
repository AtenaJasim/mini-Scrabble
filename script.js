/* 
Script.js file
Name: Atena Jasim
This file provides the mechanics for the scrabble game.
*/


var ScrabbleTiles = [];
ScrabbleTiles["A"] = { "value": 1, "original-distribution": 9,  "number-remaining": 9  };
ScrabbleTiles["B"] = { "value": 3, "original-distribution": 2,  "number-remaining": 2  };
ScrabbleTiles["C"] = { "value": 3, "original-distribution": 2,  "number-remaining": 2  };
ScrabbleTiles["D"] = { "value": 2, "original-distribution": 4,  "number-remaining": 4  };
ScrabbleTiles["E"] = { "value": 1, "original-distribution": 12, "number-remaining": 12 };
ScrabbleTiles["F"] = { "value": 4, "original-distribution": 2,  "number-remaining": 2  };
ScrabbleTiles["G"] = { "value": 2, "original-distribution": 3,  "number-remaining": 3  };
ScrabbleTiles["H"] = { "value": 4, "original-distribution": 2,  "number-remaining": 2  };
ScrabbleTiles["I"] = { "value": 1, "original-distribution": 9,  "number-remaining": 9  };
ScrabbleTiles["J"] = { "value": 8, "original-distribution": 1,  "number-remaining": 1  };
ScrabbleTiles["K"] = { "value": 5, "original-distribution": 1,  "number-remaining": 1  };
ScrabbleTiles["L"] = { "value": 1, "original-distribution": 4,  "number-remaining": 4  };
ScrabbleTiles["M"] = { "value": 3, "original-distribution": 2,  "number-remaining": 2  };
ScrabbleTiles["N"] = { "value": 1, "original-distribution": 6,  "number-remaining": 6  };
ScrabbleTiles["O"] = { "value": 1, "original-distribution": 8,  "number-remaining": 8  };
ScrabbleTiles["P"] = { "value": 3, "original-distribution": 2,  "number-remaining": 2  };
ScrabbleTiles["Q"] = { "value": 10,"original-distribution": 1,  "number-remaining": 1  };
ScrabbleTiles["R"] = { "value": 1, "original-distribution": 6,  "number-remaining": 6  };
ScrabbleTiles["S"] = { "value": 1, "original-distribution": 4,  "number-remaining": 4  };
ScrabbleTiles["T"] = { "value": 1, "original-distribution": 6,  "number-remaining": 6  };
ScrabbleTiles["U"] = { "value": 1, "original-distribution": 4,  "number-remaining": 4  };
ScrabbleTiles["V"] = { "value": 4, "original-distribution": 2,  "number-remaining": 2  };
ScrabbleTiles["W"] = { "value": 4, "original-distribution": 2,  "number-remaining": 2  };
ScrabbleTiles["X"] = { "value": 8, "original-distribution": 1,  "number-remaining": 1  };
ScrabbleTiles["Y"] = { "value": 4, "original-distribution": 2,  "number-remaining": 2  };
ScrabbleTiles["Z"] = { "value": 10,"original-distribution": 1,  "number-remaining": 1  };
ScrabbleTiles["_"] = { "value": 0, "original-distribution": 2,  "number-remaining": 2  };

const BOARD_SIZE = 15;

const TILE_IMG_BASE = "graphics_data/Scrabble_Tiles/Scrabble_Tile_";
const TILE_IMG_EXT = ".png";

let tilePool = [];
let tileIdCounter = 0;
let highestScore = 0;
let totalScore = 0;

const BOARD_BONUSES = {
    2:  { wordMult: 2, letterMult: 1 },
    6:  { wordMult: 1, letterMult: 2 },
    8:  { wordMult: 1, letterMult: 2 },
    12: { wordMult: 2, letterMult: 1 }
  };

let dictionary = new Set();
let dictionaryLoaded = false;

function loadDictionary() {
  return $.get("dictionary.txt")
    .done(function (data) {
      data.split(/\r?\n/).forEach(function (line) {
        const word = line.trim().toUpperCase();
        if (word) dictionary.add(word);
      });
      dictionaryLoaded = true;
      $("#message").text("");
    })
    .fail(function () {
      dictionaryLoaded = false;
      $("#message").text("Couldn't load dictionary.txt.");
    });
}

$(function () {
  loadDictionary();

  buildBoardRow();
  setupRackDroppable();
  resetBagAndTilePool();
  dealNewRack();

  $("#submitWordBtn").on("click", submitWord);
  $("#dealBtn").on("click", nextWord);
  $("#startOverBtn").on("click", startOver);
  $("#newLettersBtn").on("click", dealNewRack);

  $("#highestScore").text("-");
  $("#message").text("");
});

function resetBagAndTilePool() {
  tilePool = [];

  for (const letter in ScrabbleTiles) {
    if (!ScrabbleTiles.hasOwnProperty(letter)) continue;

    ScrabbleTiles[letter]["number-remaining"] =
      ScrabbleTiles[letter]["original-distribution"];

    if (letter === "_") continue;

    const count = ScrabbleTiles[letter]["original-distribution"];
    for (let i = 0; i < count; i++) {
      tilePool.push(letter);
    }
  }

  updateRemainingTilesDisplay();
}

function updateRemainingTilesDisplay() {
  $("#remainingTiles").text(tilePool.length);
}

function buildBoardRow() {
  const $row = $("#board-row");
  $row.empty();

  const widthPercent = 100 / BOARD_SIZE;

  for (let i = 0; i < BOARD_SIZE; i++) {
    const bonus = BOARD_BONUSES[i] || { wordMult: 1, letterMult: 1 };

    const $square = $("<div>", {
      "class": "board-square",
      "data-index": i,
      "data-letter-mult": bonus.letterMult,
      "data-word-mult": bonus.wordMult
    });

    $square.css({
      left: (i * widthPercent) + "%",
      width: widthPercent + "%"
    });

    $row.append($square);
  }

  $(".board-square").droppable({
    accept: function (draggable) {
      const hasTile = $(this).children(".tile").length > 0;
      if (!hasTile) return true;
      return $(this).children(".tile")[0] === draggable[0];
    },
    tolerance: "intersect",
    activeClass: "drag-active",
    hoverClass: "drag-hover",
    drop: function (event, ui) {
      const $square = $(this);
      const $tile = ui.draggable;

      $tile.detach().css({
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          margin: 0
        })
        .appendTo($square);

        const result = computeWordFromBoard();
        if(result.hasTiles && !result.contiguous) {
          $tile.detach().css({
            position: "relative",
            top: "0",
            left: "0",
            transform: "none",
            margin: "0 4px"
          })
          .appendTo("#rack");
        }

      updateCurrentWordPreview();
    }
  });
}

function setupRackDroppable() {
  $("#rack").droppable({
    accept: ".tile",
    tolerance: "intersect",
    drop: function (event, ui) {
      const $tile = ui.draggable;

      $tile.detach()
        .css({
          position: "relative",
          top: "0",
          left: "0",
          transform: "none",
          margin: "0 4px"
        })
        .appendTo("#rack");

      updateCurrentWordPreview();
    }
  });
}

function dealNewRack() {
  clearBoardAndRack();

  if (tilePool.length === 0) {
    $("#message").text("No more tiles in the bag.");
    return;
  }

  const RACK_SIZE = 7;
  for (let i = 0; i < RACK_SIZE && tilePool.length > 0; i++) {
    const letter = drawRandomTile();
    const $tile = createTile(letter);
    $("#rack").append($tile);
  }

  updateCurrentWordPreview();
}

function startOver() {
  totalScore = 0;
  $("#currentScore").text("0");
  $("#message").text("");

  resetBagAndTilePool();
  clearBoardAndRack();
  dealNewRack();
}

function drawRandomTile() {
  const idx = Math.floor(Math.random() * tilePool.length);
  const letter = tilePool.splice(idx, 1)[0];
  ScrabbleTiles[letter]["number-remaining"]--;
  updateRemainingTilesDisplay();
  return letter;
}

function createTile(letter) {
  const value = ScrabbleTiles[letter].value;
  const id = "tile-" + (tileIdCounter++);

  const $tile = $("<img>", {
    id: id,
    "class": "tile",
    src: TILE_IMG_BASE + letter + TILE_IMG_EXT,
    alt: letter,
    "data-letter": letter,
    "data-value": value
  });

  $tile.on("error", function () {
    if (!this.dataset.triedJpg) {
      this.dataset.triedJpg = "1";
      this.src = TILE_IMG_BASE + letter + ".jpg";
    }
  });

  makeTileDraggable($tile);
  return $tile;
}

function makeTileDraggable($tile) {
  $tile.draggable({
    revert: "invalid",
    containment: "#game",
    stack: ".tile",
    start: function () {
      $("#message").text("");
    }
  });
}

function clearBoardAndRack() {
  $("#rack").empty();
  $(".board-square .tile").remove();

  $("#currentWord").text("-");
  $("#message").text("");
  $("#dealBtn").prop("disabled", true);
}

function clearBoardForNextWord() {
  $(".board-square .tile").remove();
  $("#currentWord").text("-");
  $("#message").text("");
  $("#dealBtn").prop("disabled", true);
}

function refillRackToSeven() {
  const RACK_SIZE = 7;
  const currentCount = $("#rack .tile").length;
  const tilesToDraw = RACK_SIZE - currentCount;

  if (tilesToDraw <= 0) {
    return;
  }

  if (tilePool.length === 0) {
    $("#message").text("No more tiles in the bag.");
    return;
  }

  for (let i = 0; i < tilesToDraw && tilePool.length > 0; i++) {
    const letter = drawRandomTile();
    const $tile = createTile(letter);
    $("#rack").append($tile);
  }
  updateCurrentWordPreview();
}

function nextWord() {
  clearBoardForNextWord();
  refillRackToSeven();
}

function computeWordFromBoard() {
  let firstIndex = null;
  let lastIndex = null;
  const letters = [];
  let baseScore = 0;
  let wordMultiplier = 1;

  for (let i = 0; i < BOARD_SIZE; i++) {
    const $square = $('.board-square[data-index="' + i + '"]');
    const $tile = $square.children(".tile");

    if ($tile.length > 0) {
      if (firstIndex === null) firstIndex = i;
      lastIndex = i;

      const letter = $tile.data("letter");
      const value = parseInt($tile.data("value"), 10);
      const letterMult = parseInt($square.data("letter-mult"), 10) || 1;
      const wordMult = parseInt($square.data("word-mult"), 10) || 1;

      letters[i] = letter;
      baseScore += value * letterMult;
      wordMultiplier *= wordMult;
    } else {
      letters[i] = null;
    }
  }

  if (firstIndex === null) {
    return { hasTiles: false, contiguous: false, word: "", score: 0 };
  }

  let word = "";
  let contiguous = true;
  for (let i = firstIndex; i <= lastIndex; i++) {
    if (!letters[i]) {
      contiguous = false;
      break;
    }
    word += letters[i];
  }

  const totalWordScore = baseScore * wordMultiplier;

  return {
    hasTiles: true,
    contiguous: contiguous,
    word: word,
    score: totalWordScore
  };
}

function updateCurrentWordPreview() {
  const result = computeWordFromBoard();

  if (!result.hasTiles) {
    $("#currentWord").text("-");
    return;
  }

  if (!result.contiguous) {
    $("#currentWord").text("(gaps)");
    return;
  }

  $("#currentWord").text(result.word.toUpperCase());
}

function submitWord() {
  if (!dictionaryLoaded) {
    $("#message").text("Dictionary is still loading. Please try again in a moment.");
    return;
  }

  const result = computeWordFromBoard();

  if (!result.hasTiles) {
    $("#message").text("Place at least one tile on the board before checking.");
    return;
  }

  if (!result.contiguous) {
    $("#message").text("Your tiles must form one continuous word with no gaps.");
    return;
  }

  const word = result.word.toUpperCase();
  $("#currentWord").text(word);

  if (word.length < 2) {
    $("#message").text("Words must have at least 2 letters.");
    return;
  }

  if (!dictionary.has(word)) {
    $("#message").text('"' + word + '" is not in the dictionary.');
    return;
  }

  const score = result.score;
  totalScore += score;
  $("#currentScore").text(totalScore);

  if (totalScore > highestScore) {
    highestScore = totalScore;
    $("#highestScore").text(totalScore);
  }

  $("#message").text('"' + word + '" is valid! Score: ' + score);
  $(".board-square .tile").draggable("disable");
  $("#dealBtn").prop("disabled", false);
}
