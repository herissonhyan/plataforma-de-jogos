
import './style.css';

document.addEventListener('DOMContentLoaded', () => {
    const gameSelection = document.getElementById('game-selection');
    const gameView = document.getElementById('game-view');
    const gameGrid = document.getElementById('game-grid');
    const backButton = document.getElementById('back-button');
    const gameTitle = document.getElementById('game-title');
    const gameBoardContainer = document.getElementById('game-board-container');

    // This will hold the cleanup function for the currently active game.
    let activeGameCleanup: (() => void) | null = null;

    const games = [
        { id: 'memory-game', name: 'Jogo da Memória', icon: '🧠', implemented: true },
        { id: 'whack-a-mole', name: 'Acerte o Mocó', icon: '🔨', implemented: true },
        { id: 'secret-word', name: 'Palavra Secreta', icon: '🤫', implemented: true },
        { id: 'jigsaw', name: 'Quebra-cabeça', icon: '🧩', implemented: true },
        { id: 'match-food', name: 'Animal e Comida', icon: '🍎', implemented: true },
        { id: 'minesweeper', name: 'Campo minado com cascavel', icon: '🐍', implemented: true },
        { id: 'cross-road', name: 'Atravessar a rua com cururu', icon: '🐸', implemented: true },
        { id: 'hidden-image', name: 'Descubra o animal', icon: '🖼️', implemented: true },
        { id: 'word-search', name: 'Caça palavras', icon: '🔍', implemented: true },
        { id: 'coloring', name: 'Jogos de colorir', icon: '🎨', implemented: true },
    ];

    function showGameSelection() {
        // Stop any running game logic (like intervals) before clearing the view.
        if (activeGameCleanup) {
            activeGameCleanup();
            activeGameCleanup = null;
        }
        if (gameSelection) gameSelection.classList.remove('hidden');
        if (gameView) gameView.classList.add('hidden');
        if (gameBoardContainer) gameBoardContainer.innerHTML = '';
    }

    function showGameView(gameId: string) {
        const game = games.find(g => g.id === gameId);
        if (!game || !game.implemented) return;

        // Clean up any previously running game before starting a new one.
        if (activeGameCleanup) {
            activeGameCleanup();
            activeGameCleanup = null;
        }

        if (gameSelection) gameSelection.classList.add('hidden');
        if (gameView) gameView.classList.remove('hidden');
        if (gameTitle) gameTitle.textContent = game.name;

        // Launch the selected game and store its cleanup function if it returns one.
        if (game.id === 'memory-game') initMemoryGame();
        else if (game.id === 'whack-a-mole') activeGameCleanup = initWhackAMole();
        else if (game.id === 'secret-word') initSecretWord();
        else if (game.id === 'jigsaw') initJigsaw();
        else if (game.id === 'match-food') initMatchFood();
        else if (game.id === 'minesweeper') initMinesweeper();
        else if (game.id === 'cross-road') activeGameCleanup = initCrossRoad();
        else if (game.id === 'hidden-image') initHiddenImage();
        else if (game.id === 'word-search') initWordSearch();
        else if (game.id === 'coloring') initColoring();
    }
    
    // Create game cards
    if (gameGrid) {
        games.forEach(game => {
            const card = document.createElement('div');
            card.className = 'game-card';
            card.innerHTML = `<div class="icon">${game.icon}</div><h3>${game.name}</h3>`;
            if (game.implemented) {
                card.addEventListener('click', () => showGameView(game.id));
            } else {
                card.classList.add('disabled');
                card.innerHTML += `<div class="coming-soon">Em Breve</div>`;
            }
            gameGrid.appendChild(card);
        });
    }

    if (backButton) {
        backButton.addEventListener('click', showGameSelection);
    }
    
    // --- GENERIC END GAME MODAL ---
    function showEndGameModal(message: string, replayCallback: () => void) {
        const existingModal = document.getElementById('win-modal');
        if (existingModal) existingModal.remove();

        const modal = document.createElement('div');
        modal.id = 'win-modal';
        modal.innerHTML = `
            <div class="modal-content">
                <h2>${message}</h2>
                <button id="play-again-button">Jogar Novamente</button>
            </div>
        `;
        document.body.appendChild(modal);
        const playAgainButton = document.getElementById('play-again-button');
        if (playAgainButton) {
            playAgainButton.addEventListener('click', () => {
                document.body.removeChild(modal);
                replayCallback();
            });
            playAgainButton.focus();
        }
    }

    // --- MEMORY GAME LOGIC ---
    function initMemoryGame() {
        const animals = [
            'arara-azul', 'tatu-bola', 'mico-leao', 'tamandua',
            'onca-pintada', 'capivara', 'jacare', 'sagui'
        ];
        const cards = [...animals, ...animals];
        
        for (let i = cards.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [cards[i], cards[j]] = [cards[j], cards[i]];
        }
        
        let flippedCards: HTMLElement[] = [];
        let matchedPairs = 0;
        let lockBoard = false;

        const board = document.createElement('div');
        board.id = 'memory-game-board';
        if (gameBoardContainer) {
            gameBoardContainer.innerHTML = '';
            gameBoardContainer.appendChild(board);
        }
        
        cards.forEach(animal => {
            const cardElement = document.createElement('div');
            cardElement.classList.add('memory-card');
            cardElement.dataset.animal = animal;
            cardElement.setAttribute('role', 'button');
            cardElement.setAttribute('tabindex', '0');
            cardElement.setAttribute('aria-label', `Carta, verso`);


            cardElement.innerHTML = `
                <div class="card-face card-front"><span>${animal.replace('-', ' ')}</span></div>
                <div class="card-face card-back">?</div>
            `;
            
            const handleCardClick = () => {
                 if (lockBoard || cardElement.classList.contains('matched')) return;

                if (flippedCards.length === 1 && flippedCards[0] === cardElement) {
                    cardElement.classList.remove('is-flipped');
                    cardElement.setAttribute('aria-label', 'Carta, verso');
                    flippedCards = [];
                    return;
                }
                
                if (cardElement.classList.contains('is-flipped')) return;

                cardElement.classList.add('is-flipped');
                cardElement.setAttribute('aria-label', `Carta, frente: ${animal.replace('-', ' ')}`);
                flippedCards.push(cardElement);

                if (flippedCards.length === 2) {
                    lockBoard = true;
                    checkForMatch();
                }
            };

            cardElement.addEventListener('click', handleCardClick);
            cardElement.addEventListener('keydown', (e) => {
                if(e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleCardClick();
                }
            });
            board.appendChild(cardElement);
        });

        function checkForMatch() {
            const [card1, card2] = flippedCards;
            const isMatch = card1.dataset.animal === card2.dataset.animal;
            isMatch ? disableCards() : unflipCards();
        }

        function disableCards() {
            if (flippedCards[0] && flippedCards[1]) {
                flippedCards[0].classList.add('matched');
                flippedCards[1].classList.add('matched');
                flippedCards[0].setAttribute('tabindex', '-1');
                flippedCards[1].setAttribute('tabindex', '-1');
            }
            matchedPairs++;
            resetTurn();
            if (matchedPairs === animals.length) {
                setTimeout(() => showEndGameModal('Parabéns, você venceu!', initMemoryGame), 500);
            }
        }

        function unflipCards() {
            setTimeout(() => {
                if(flippedCards[0] && flippedCards[1]) {
                    flippedCards[0].classList.remove('is-flipped');
                    flippedCards[1].classList.remove('is-flipped');
                    flippedCards[0].setAttribute('aria-label', `Carta, verso`);
                    flippedCards[1].setAttribute('aria-label', `Carta, verso`);
                }
                resetTurn();
            }, 1000);
        }
        
        function resetTurn() {
            flippedCards = [];
            lockBoard = false;
        }
    }

    // --- WHACK-A-MOLE LOGIC ---
    function initWhackAMole(): () => void {
        let score = 0;
        let timeLeft = 30;
        let moleInterval: number;
        let timerInterval: number;

        if (gameBoardContainer) {
            gameBoardContainer.innerHTML = `
                <div class="whack-game-info">
                    <span>Pontos: <span id="whack-score">0</span></span>
                    <span>Tempo: <span id="whack-time">30</span>s</span>
                </div>
                <div id="whack-a-mole-board"></div>
            `;
        }

        const board = document.getElementById('whack-a-mole-board');
        const scoreDisplay = document.getElementById('whack-score');
        const timeDisplay = document.getElementById('whack-time');

        if (!board || !scoreDisplay || !timeDisplay) {
            console.error("Whack-a-mole elements not found");
            return () => {}; // Return empty cleanup if setup fails
        }

        for (let i = 0; i < 9; i++) {
            const hole = document.createElement('div');
            hole.className = 'hole';
            const mole = document.createElement('div');
            mole.className = 'mole';
            mole.addEventListener('click', whack);
            hole.appendChild(mole);
            board.appendChild(hole);
        }

        function whack(this: HTMLElement) {
            score++;
            if (scoreDisplay) scoreDisplay.textContent = score.toString();
            this.style.display = 'none';
        }

        function popMole() {
            const moles = document.querySelectorAll<HTMLElement>('.hole .mole');
            moles.forEach(mole => mole.style.display = 'none');
            if (moles.length > 0) {
                const randomIndex = Math.floor(Math.random() * moles.length);
                if (moles[randomIndex]) {
                    moles[randomIndex].style.display = 'block';
                }
            }
        }

        function countdown() {
            timeLeft--;
            if (timeDisplay) timeDisplay.textContent = timeLeft.toString();
            if (timeLeft <= 0) {
                clearInterval(moleInterval);
                clearInterval(timerInterval);
                showEndGameModal(`Fim de jogo! Sua pontuação: ${score}`, initWhackAMole);
            }
        }
        
        moleInterval = window.setInterval(popMole, 800);
        timerInterval = window.setInterval(countdown, 1000);

        return () => {
            clearInterval(moleInterval);
            clearInterval(timerInterval);
        };
    }

    // --- SECRET WORD LOGIC ---
    function initSecretWord() {
        const words = ['JACARE', 'CAPIVARA', 'TAMANDUA', 'TATUBOLA', 'ARARA', 'SAGUI'];
        const selectedWord = words[Math.floor(Math.random() * words.length)];
        let guessedLetters: string[] = [];
        let wrongGuesses = 0;
        const maxWrongGuesses = 6;

        if (gameBoardContainer) {
            gameBoardContainer.innerHTML = `
                <div id="secret-word-container">
                    <div id="word-display"></div>
                    <div id="guesses-left">Tentativas restantes: ${maxWrongGuesses}</div>
                    <div id="keyboard"></div>
                </div>
            `;
        }

        const wordDisplay = document.getElementById('word-display');
        const keyboard = document.getElementById('keyboard');
        const guessesLeftDisplay = document.getElementById('guesses-left');

        function renderWord() {
            if (!wordDisplay) return;
            wordDisplay.innerHTML = selectedWord
                .split('')
                .map(letter => `<span class="letter">${guessedLetters.includes(letter) ? letter : '_'}</span>`)
                .join('');
            
            const isWinner = selectedWord.split('').every(letter => guessedLetters.includes(letter));
            if (isWinner) {
                setTimeout(() => showEndGameModal('Você venceu!', initSecretWord), 200);
            }
        }

        function handleGuess(letter: string) {
            const keyElement = document.querySelector(`.key[data-key="${letter}"]`);
            if (guessedLetters.includes(letter) || wrongGuesses >= maxWrongGuesses || keyElement?.classList.contains('disabled')) return;
            
            guessedLetters.push(letter);
            
            if (keyElement) {
                keyElement.classList.add('disabled');
            }

            if (selectedWord.includes(letter)) {
                renderWord();
            } else {
                wrongGuesses++;
                if (guessesLeftDisplay) {
                    guessesLeftDisplay.textContent = `Tentativas restantes: ${maxWrongGuesses - wrongGuesses}`;
                }
                if (wrongGuesses >= maxWrongGuesses) {
                    setTimeout(() => showEndGameModal(`Você perdeu! A palavra era: ${selectedWord}`, initSecretWord), 200);
                }
            }
        }
        
        'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach(letter => {
            const key = document.createElement('button');
            key.className = 'key';
            key.textContent = letter;
            key.dataset.key = letter;
            key.addEventListener('click', () => handleGuess(letter));
            if (keyboard) keyboard.appendChild(key);
        });

        renderWord();
    }

    // --- JIGSAW PUZZLE LOGIC ---
    function initJigsaw() {
        const pieceCount = 9; // 3x3 grid
        let selectedPiece: HTMLElement | null = null;

        if (gameBoardContainer) {
            gameBoardContainer.innerHTML = `
                <div class="jigsaw-instructions">Toque na peça, depois toque no lugar certo!</div>
                <div id="jigsaw-container">
                    <div id="puzzle-board"></div>
                    <div id="piece-container"></div>
                </div>
            `;
        }
        
        const puzzleBoard = document.getElementById('puzzle-board');
        const pieceContainer = document.getElementById('piece-container');
        const pieces: HTMLElement[] = [];

        if (!puzzleBoard || !pieceContainer) return;

        for (let i = 0; i < pieceCount; i++) {
            const slot = document.createElement('div');
            slot.className = 'puzzle-slot';
            slot.dataset.index = i.toString();
            slot.setAttribute('aria-label', `Espaço do quebra-cabeça ${i+1}`);
            slot.addEventListener('click', () => onSlotClick(slot));
            puzzleBoard.appendChild(slot);

            const piece = document.createElement('div');
            piece.className = 'puzzle-piece';
            piece.id = `piece-${i}`;
            piece.dataset.index = i.toString();
            piece.innerHTML = `<span>${i + 1}</span>`;
            piece.setAttribute('role', 'button');
            piece.setAttribute('tabindex', '0');
            
            const handlePieceClick = () => onPieceClick(piece);
            piece.addEventListener('click', handlePieceClick);
            piece.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handlePieceClick();
                }
            });
            pieces.push(piece);
        }

        pieces.sort(() => Math.random() - 0.5).forEach(p => pieceContainer.appendChild(p));

        function onPieceClick(piece: HTMLElement) {
            if (selectedPiece) {
                selectedPiece.classList.remove('selected');
            }
            if (selectedPiece === piece) {
                selectedPiece = null; // Deselect if tapping the same piece
            } else {
                selectedPiece = piece;
                selectedPiece.classList.add('selected');
            }
        }

        function onSlotClick(slot: HTMLElement) {
            if (!selectedPiece || slot.hasChildNodes()) return;

            if (selectedPiece.dataset.index === slot.dataset.index) {
                slot.appendChild(selectedPiece);
                selectedPiece.classList.remove('selected');
                selectedPiece.classList.add('placed');
                selectedPiece.setAttribute('tabindex', '-1');
                selectedPiece = null;
                checkWin();
            } else {
                selectedPiece.classList.remove('selected');
                selectedPiece.classList.add('shake');
                setTimeout(() => {
                    if(selectedPiece) selectedPiece.classList.remove('shake');
                    selectedPiece = null;
                }, 500);
            }
        }

        function checkWin() {
            const correctPieces = document.querySelectorAll('.puzzle-slot .puzzle-piece').length;
            if (correctPieces === pieceCount) {
                showEndGameModal('Quebra-cabeça completo!', initJigsaw);
            }
        }
    }

    // --- MATCH FOOD LOGIC ---
    function initMatchFood() {
        const pairs: { [key: string]: string } = {
            'arara': 'frutas',
            'onca': 'capivara',
            'mico': 'insetos',
            'jacare': 'peixe'
        };
        const animals = Object.keys(pairs);
        const foods = Object.values(pairs).sort(() => Math.random() - 0.5);
        let correctMatches = 0;
        let selectedFood: HTMLElement | null = null;

        if(gameBoardContainer) {
            gameBoardContainer.innerHTML = `
                <div class="match-game-instructions">Toque na comida, depois toque no animal que a come!</div>
                <div id="match-game-container">
                    <div id="animals-column"></div>
                    <div id="foods-column"></div>
                </div>
            `;
        }

        const animalsColumn = document.getElementById('animals-column');
        const foodsColumn = document.getElementById('foods-column');
        
        if (!animalsColumn || !foodsColumn) return;

        animals.forEach(animal => {
            const animalDiv = document.createElement('div');
            animalDiv.className = 'animal-target';
            animalDiv.textContent = animal.charAt(0).toUpperCase() + animal.slice(1);
            animalDiv.dataset.animal = animal;
            animalDiv.addEventListener('click', () => onAnimalClick(animalDiv));
            animalsColumn.appendChild(animalDiv);
        });
        
        foods.forEach(food => {
            const foodDiv = document.createElement('div');
            foodDiv.className = 'food-item';
            foodDiv.textContent = food.charAt(0).toUpperCase() + food.slice(1);
            foodDiv.dataset.food = food;
            foodDiv.addEventListener('click', () => onFoodClick(foodDiv));
            foodsColumn.appendChild(foodDiv);
        });

        function onFoodClick(foodElement: HTMLElement) {
            if (foodElement.classList.contains('placed')) return;

            if (selectedFood) {
                selectedFood.classList.remove('selected');
            }
            if (selectedFood === foodElement) {
                selectedFood = null;
            } else {
                selectedFood = foodElement;
                selectedFood.classList.add('selected');
            }
        }

        function onAnimalClick(animalTarget: HTMLElement) {
            if (!selectedFood || animalTarget.querySelector('.food-item')) return;

            const animalName = animalTarget.dataset.animal;
            const foodName = selectedFood.dataset.food;

            if (animalName && foodName && pairs[animalName] === foodName) {
                animalTarget.appendChild(selectedFood);
                selectedFood.classList.remove('selected');
                selectedFood.classList.add('placed');
                animalTarget.classList.add('correct');
                selectedFood = null;
                correctMatches++;
                if (correctMatches === animals.length) {
                    showEndGameModal('Parabéns, você combinou todos!', initMatchFood);
                }
            } else if (selectedFood) {
                selectedFood.classList.remove('selected');
                animalTarget.classList.add('shake');
                setTimeout(() => {
                    animalTarget.classList.remove('shake');
                }, 500);
                selectedFood = null;
            }
        }
    }
    
    // --- MINESWEEPER LOGIC ---
    function initMinesweeper() {
        const rows = 8;
        const cols = 8;
        const snakes = 10;
        let boardState: any[] = [];
        let isGameOver = false;
        let flagMode = false;

        if (gameBoardContainer) {
            gameBoardContainer.innerHTML = `
                <div id="minesweeper-controls">
                    <button id="flag-toggle">Modo: Revelar 🧐</button>
                    <span>Serpentes restantes: <span id="snakes-left">${snakes}</span></span>
                </div>
                <div id="minesweeper-board"></div>
            `;
        }

        const boardElement = document.getElementById('minesweeper-board');
        const flagToggleButton = document.getElementById('flag-toggle');
        const snakesLeftDisplay = document.getElementById('snakes-left');

        if (!boardElement || !flagToggleButton || !snakesLeftDisplay) return;

        flagToggleButton.addEventListener('click', () => {
            flagMode = !flagMode;
            flagToggleButton.textContent = flagMode ? 'Modo: Marcar 🚩' : 'Modo: Revelar 🧐';
            boardElement.classList.toggle('flag-mode', flagMode);
        });

        function createBoard() {
            boardState = Array(rows).fill(null).map(() => Array(cols).fill(null).map(() => ({
                isSnake: false,
                isRevealed: false,
                isFlagged: false,
                adjacentSnakes: 0
            })));

            let snakesPlaced = 0;
            while (snakesPlaced < snakes) {
                const r = Math.floor(Math.random() * rows);
                const c = Math.floor(Math.random() * cols);
                if (!boardState[r][c].isSnake) {
                    boardState[r][c].isSnake = true;
                    snakesPlaced++;
                }
            }
            
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    if (boardState[r][c].isSnake) continue;
                    let count = 0;
                    for (let i = -1; i <= 1; i++) {
                        for (let j = -1; j <= 1; j++) {
                            const newR = r + i;
                            const newC = c + j;
                            if (newR >= 0 && newR < rows && newC >= 0 && newC < cols && boardState[newR][newC].isSnake) {
                                count++;
                            }
                        }
                    }
                    boardState[r][c].adjacentSnakes = count;
                }
            }
        }

        function renderBoard() {
            boardElement.innerHTML = '';
            boardElement.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
            let flags = 0;
            boardState.forEach((row, r) => {
                row.forEach((cell, c) => {
                    const cellEl = document.createElement('div');
                    cellEl.className = 'mine-cell';
                    if (cell.isRevealed) {
                        cellEl.classList.add('revealed');
                        if (cell.isSnake) {
                            cellEl.textContent = '🐍';
                        } else if (cell.adjacentSnakes > 0) {
                            cellEl.textContent = cell.adjacentSnakes.toString();
                            cellEl.style.color = `var(--mine-num-${cell.adjacentSnakes})`;
                        }
                    } else if (cell.isFlagged) {
                        cellEl.textContent = '🚩';
                        flags++;
                    }
                    cellEl.addEventListener('click', () => handleCellClick(r, c));
                    boardElement.appendChild(cellEl);
                });
            });
            snakesLeftDisplay.textContent = (snakes - flags).toString();
        }

        function handleCellClick(r: number, c: number) {
            if (isGameOver || boardState[r][c].isRevealed) return;
            const cell = boardState[r][c];

            if (flagMode) {
                cell.isFlagged = !cell.isFlagged;
            } else {
                if (cell.isFlagged) return;
                revealCell(r, c);
                if (cell.isSnake) {
                    gameOver(false);
                }
            }
            checkWin();
            renderBoard();
        }
        
        function revealCell(r: number, c: number) {
             if (r < 0 || r >= rows || c < 0 || c >= cols || boardState[r][c].isRevealed || boardState[r][c].isFlagged) {
                return;
            }
            const cell = boardState[r][c];
            cell.isRevealed = true;
            if (cell.adjacentSnakes === 0 && !cell.isSnake) {
                for (let i = -1; i <= 1; i++) {
                    for (let j = -1; j <= 1; j++) {
                        if (i === 0 && j === 0) continue;
                        revealCell(r + i, c + j);
                    }
                }
            }
        }

        function gameOver(isWin: boolean) {
            isGameOver = true;
            boardState.forEach(row => row.forEach(cell => cell.isRevealed = true));
            renderBoard();
            setTimeout(() => {
                const message = isWin ? 'Você limpou o campo!' : 'Você encontrou uma cascavel!';
                showEndGameModal(message, initMinesweeper);
            }, 1000);
        }

        function checkWin() {
            const revealedCount = boardState.flat().filter(cell => cell.isRevealed).length;
            if (revealedCount === rows * cols - snakes) {
                gameOver(true);
            }
        }
        createBoard();
        renderBoard();
    }

    // --- CROSS ROAD LOGIC ---
    function initCrossRoad(): () => void {
        const gameWidth = 300;
        const gameHeight = 400;
        const playerSize = 20;
        const laneHeight = 40;
        let playerPos = { x: gameWidth / 2 - playerSize / 2, y: gameHeight - playerSize };
        let cars: any[] = [];
        let animationFrameId: number;

        if(gameBoardContainer) {
            gameBoardContainer.innerHTML = `
                <div id="cross-road-game" style="width:${gameWidth}px; height:${gameHeight}px;">
                    <div id="cross-road-player">🐸</div>
                </div>
                <div id="d-pad">
                    <button id="d-pad-up">⬆️</button>
                    <div>
                        <button id="d-pad-left">⬅️</button>
                        <button id="d-pad-right">➡️</button>
                    </div>
                    <button id="d-pad-down">⬇️</button>
                </div>
            `;
        }

        const gameArea = document.getElementById('cross-road-game');
        const player = document.getElementById('cross-road-player') as HTMLElement;

        if (!gameArea || !player) return () => {};

        function createCar(lane: number) {
            const speed = Math.random() * 2 + 1;
            const direction = Math.random() < 0.5 ? 1 : -1;
            const car = document.createElement('div');
            car.className = 'car';
            car.style.width = `${Math.random() * 30 + 30}px`;
            car.style.top = `${lane * laneHeight + 5}px`;
            car.style.backgroundColor = `hsl(${Math.random() * 360}, 80%, 50%)`;
            gameArea.appendChild(car);
            cars.push({
                element: car,
                x: direction === 1 ? -60 : gameWidth,
                y: lane * laneHeight + 5,
                width: parseInt(car.style.width),
                speed,
                direction
            });
        }

        for (let i = 1; i < gameHeight / laneHeight - 1; i++) {
            if (Math.random() < 0.8) createCar(i);
        }

        function gameLoop() {
            let collision = false;
            cars.forEach(car => {
                car.x += car.speed * car.direction;
                if (car.direction === 1 && car.x > gameWidth) car.x = -car.width;
                if (car.direction === -1 && car.x < -car.width) car.x = gameWidth;
                car.element.style.left = `${car.x}px`;

                // Collision detection
                if (playerPos.x < car.x + car.width &&
                    playerPos.x + playerSize > car.x &&
                    playerPos.y < car.y + 30 &&
                    playerPos.y + playerSize > car.y) {
                    collision = true;
                }
            });

            if (collision) {
                 gameOver(false);
                 return;
            }

            if (playerPos.y <= 0) {
                gameOver(true);
                return;
            }
            animationFrameId = requestAnimationFrame(gameLoop);
        }

        function gameOver(isWin: boolean) {
            cancelAnimationFrame(animationFrameId);
            const message = isWin ? 'Você atravessou!' : 'Fim de Jogo!';
            setTimeout(() => showEndGameModal(message, initCrossRoad), 200);
        }

        function movePlayer(dx: number, dy: number) {
            playerPos.x = Math.max(0, Math.min(gameWidth - playerSize, playerPos.x + dx));
            playerPos.y = Math.max(0, Math.min(gameHeight - playerSize, playerPos.y + dy));
            player.style.left = `${playerPos.x}px`;
            player.style.top = `${playerPos.y}px`;
        }
        
        document.getElementById('d-pad-up')?.addEventListener('click', () => movePlayer(0, -laneHeight));
        document.getElementById('d-pad-down')?.addEventListener('click', () => movePlayer(0, laneHeight));
        document.getElementById('d-pad-left')?.addEventListener('click', () => movePlayer(-playerSize, 0));
        document.getElementById('d-pad-right')?.addEventListener('click', () => movePlayer(playerSize, 0));

        movePlayer(0, 0);
        gameLoop();

        return () => {
            cancelAnimationFrame(animationFrameId);
        };
    }
    
    // --- HIDDEN IMAGE LOGIC ---
    function initHiddenImage() {
        const animals = [
            { name: 'arara', url: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMgAAADICAYAAACtWK6eAAADMElEQVR4nO3dO27UQBBA0cZkXGcjYxPYjAVgJKYhdp1YINJIEhmGnW1a3A0kGou4hB/A493P+3s+vj18nJ2dna2/X/b76gBgvAABgRGAgMCIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECIAEBgRAAgMCIgAICIwECI58Az3fVf6bA/fIAAAAASUVORK5CYII=' },
            { name: 'onca', url: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMgAAADICAYAAACtWK6eAAAFJElEQVR4nO3dv27cRBgF8O+uJAtWYAaWbMEiI4eQbMGCZUNSFCmKTEMa0pCmKCYgSkhVpUoFChYwQzIUiY7/j88v+7a7d+893kgeWXd3b+/b3V1dXV379d4XnQCAcRMQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBax4e+0wQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGBEQGB-ax/t-gAAAABJRU5ErkJggg==' },
            { name: 'tamandua', url: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMgAAADICAYAAACtWK6eAAACMElEQVR4nO3dsW0AIAzAQOV4/51rR5NQBBTBkFzI0gMEJHD87Y9/APz0CgQIBAgECBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgicEc+o/gA3/QBAgECBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBAIEAgQCBDILwH24P0v01nBAAAAAElFTkSuQmCC' }
        ];
        const currentAnimal = animals[Math.floor(Math.random() * animals.length)];
        const gridSize = 5;

        if (gameBoardContainer) {
            gameBoardContainer.innerHTML = `
                <div id="hidden-image-container">
                    <div id="hidden-image-board" style="background-image: url(${currentAnimal.url})"></div>
                    <div id="hidden-image-controls">
                        <input type="text" id="guess-input" placeholder="Qual é o animal?">
                        <button id="guess-button">Adivinhar</button>
                    </div>
                </div>
            `;
        }

        const board = document.getElementById('hidden-image-board');
        const guessInput = document.getElementById('guess-input') as HTMLInputElement;
        const guessButton = document.getElementById('guess-button');
        if (!board || !guessInput || !guessButton) return;

        for (let i = 0; i < gridSize * gridSize; i++) {
            const tile = document.createElement('div');
            tile.className = 'cover-tile';
            tile.addEventListener('click', () => {
                tile.style.opacity = '0';
            }, { once: true });
            board.appendChild(tile);
        }

        guessButton.addEventListener('click', () => {
            if (guessInput.value.toLowerCase().trim() === currentAnimal.name) {
                showEndGameModal('Você acertou!', initHiddenImage);
            } else {
                guessInput.classList.add('shake');
                setTimeout(() => guessInput.classList.remove('shake'), 500);
            }
        });
    }

    // --- WORD SEARCH LOGIC ---
    function initWordSearch() {
        const gridSize = 10;
        const words = ['ARARA', 'ONCA', 'MICO', 'TATU', 'SAGUI', 'JACARE'];
        type PlacedWord = { word: string; cells: {r: number, c: number}[] };
        const placedWords: PlacedWord[] = [];
        let grid: string[][] = Array(gridSize).fill(null).map(() => Array(gridSize).fill(''));
        let firstLetter: { el: HTMLElement, r: number, c: number } | null = null;

        if (gameBoardContainer) {
            gameBoardContainer.innerHTML = `
                <div id="word-search-container">
                    <div id="word-search-grid"></div>
                    <div id="word-list-container">
                        <h3>Palavras:</h3>
                        <ul id="word-list"></ul>
                    </div>
                </div>
            `;
        }

        const gridElement = document.getElementById('word-search-grid');
        const wordListElement = document.getElementById('word-list');
        if (!gridElement || !wordListElement) return;

        function placeWords() {
            words.forEach(word => {
                let placed = false;
                while (!placed) {
                    const direction = Math.random() > 0.5 ? 'H' : 'V';
                    const r = Math.floor(Math.random() * gridSize);
                    const c = Math.floor(Math.random() * gridSize);
                    const wordCells: {r: number, c: number}[] = [];
                    
                    if (direction === 'H' && c + word.length <= gridSize) {
                        let canPlace = true;
                        for (let i = 0; i < word.length; i++) {
                            if (grid[r][c + i] !== '' && grid[r][c + i] !== word[i]) {
                                canPlace = false;
                                break;
                            }
                        }
                        if (canPlace) {
                            for (let i = 0; i < word.length; i++) {
                                grid[r][c + i] = word[i];
                                wordCells.push({r, c: c + i});
                            }
                            placedWords.push({word, cells: wordCells});
                            placed = true;
                        }
                    } else if (direction === 'V' && r + word.length <= gridSize) {
                         let canPlace = true;
                        for (let i = 0; i < word.length; i++) {
                            if (grid[r + i][c] !== '' && grid[r + i][c] !== word[i]) {
                                canPlace = false;
                                break;
                            }
                        }
                        if (canPlace) {
                            for (let i = 0; i < word.length; i++) {
                                grid[r + i][c] = word[i];
                                wordCells.push({r: r + i, c});
                            }
                             placedWords.push({word, cells: wordCells});
                            placed = true;
                        }
                    }
                }
            });
        }
        
        function fillGrid() {
            const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
            for (let r = 0; r < gridSize; r++) {
                for (let c = 0; c < gridSize; c++) {
                    if (grid[r][c] === '') {
                        grid[r][c] = alphabet[Math.floor(Math.random() * alphabet.length)];
                    }
                }
            }
        }
        
        function render() {
            gridElement.innerHTML = '';
            gridElement.style.gridTemplateColumns = `repeat(${gridSize}, 1fr)`;
            grid.forEach((row, r) => {
                row.forEach((letter, c) => {
                    const cell = document.createElement('div');
                    cell.className = 'letter-cell';
                    cell.textContent = letter;
                    cell.dataset.r = r.toString();
                    cell.dataset.c = c.toString();
                    cell.setAttribute('role', 'button');
                    cell.setAttribute('tabindex', '0');

                    const handleCellClick = () => onLetterClick(cell, r, c);

                    cell.addEventListener('click', handleCellClick);
                    cell.addEventListener('keydown', (e) => {
                       if (e.key === 'Enter' || e.key === ' ') {
                           e.preventDefault();
                           handleCellClick();
                       }
                    });
                    gridElement.appendChild(cell);
                });
            });
            wordListElement.innerHTML = words.map(word => `<li data-word="${word}">${word}</li>`).join('');
        }

        function onLetterClick(el: HTMLElement, r: number, c: number) {
            if (!firstLetter) {
                firstLetter = { el, r, c };
                el.classList.add('selected');
            } else {
                const secondLetter = { el, r, c };
                let potentialWord = '';
                const cellsToHighlight : HTMLElement[] = [];
                
                // Horizontal
                if (firstLetter.r === secondLetter.r) {
                    const start = Math.min(firstLetter.c, secondLetter.c);
                    const end = Math.max(firstLetter.c, secondLetter.c);
                    for (let i = start; i <= end; i++) {
                        potentialWord += grid[firstLetter.r][i];
                        cellsToHighlight.push(document.querySelector(`.letter-cell[data-r="${firstLetter.r}"][data-c="${i}"]`) as HTMLElement);
                    }
                } // Vertical
                else if (firstLetter.c === secondLetter.c) {
                    const start = Math.min(firstLetter.r, secondLetter.r);
                    const end = Math.max(firstLetter.r, secondLetter.r);
                     for (let i = start; i <= end; i++) {
                        potentialWord += grid[i][firstLetter.c];
                        cellsToHighlight.push(document.querySelector(`.letter-cell[data-r="${i}"][data-c="${firstLetter.c}"]`) as HTMLElement);
                    }
                }
                
                checkWord(potentialWord, cellsToHighlight);
                checkWord(potentialWord.split('').reverse().join(''), cellsToHighlight.reverse()); // Check reversed

                firstLetter.el.classList.remove('selected');
                firstLetter = null;
            }
        }

        function checkWord(word: string, cells: HTMLElement[]) {
            if (words.includes(word)) {
                const wordListItem = document.querySelector(`#word-list li[data-word="${word}"]`);
                if (wordListItem && !wordListItem.classList.contains('found')) {
                    wordListItem.classList.add('found');
                    cells.forEach(cell => cell.classList.add('found'));
                    if(document.querySelectorAll('#word-list li.found').length === words.length) {
                        showEndGameModal('Você encontrou todas!', initWordSearch);
                    }
                }
            }
        }

        placeWords();
        fillGrid();
        render();
    }
    
    // --- COLORING LOGIC ---
    function initColoring() {
        let selectedColor = '#ff0000';
        const colors = ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff', '#ffa500', '#800080', '#008000', '#8B4513', '#FFFFFF', '#000000'];
        const drawings = [
            {
                name: 'Tatu',
                svg: `<svg viewBox="0 0 200 200" id="coloring-svg">
                          <g id="tatu">
                            <path class="colorable" d="M34,103 C26,80 33,53 52,42 C75,28 105,25 129,38 C157,53 173,83 170,112 C165,150 128,172 90,168 C55,165 37,130 34,103 Z" />
                            <path class="colorable" d="M52,42 C58,60 75,75 95,80 C115,85 138,82 155,70" />
                            <path class="colorable" d="M155,70 C165,85 168,105 160,120" />
                            <path class="colorable" d="M95,80 C80,105 70,135 75,158" />
                            <path class="colorable" d="M120,82 C115,110 118,140 130,162" />
                            <circle cx="50" cy="45" r="5" fill="black" />
                          </g>
                        </svg>`
            },
            {
                name: 'Jacaré',
                svg: `<svg viewBox="0 0 200 200" id="coloring-svg">
                          <g id="jacare">
                            <path class="colorable" d="M18,97 C30,90 80,85 110,95 L180,85 C185,100 180,115 170,120 L110,125 C80,130 30,125 15,110 C5,100 10,102 18,97 Z" />
                            <path class="colorable" d="M110,95 C105,80 115,65 130,60 C150,55 170,60 180,85 L110,95 Z" />
                            <path class="colorable" d="M168,120 L160,135 L145,130 L150,122 L168,120 Z" />
                            <path class="colorable" d="M140,122 L132,138 L118,132 L125,124 L140,122 Z" />
                            <circle cx="150" cy="75" r="4" fill="black" />
                            <path d="M115,86 C125,84 135,84 145,86" stroke="black" stroke-width="1" fill="none" />
                          </g>
                        </svg>`
            }
        ];
        
        if (gameBoardContainer) {
            gameBoardContainer.innerHTML = `
                <div id="coloring-container">
                    <div id="drawing-selection"></div>
                    <div id="color-palette"></div>
                    <div id="canvas-container">
                        <p>Escolha um desenho para colorir!</p>
                    </div>
                </div>
            `;
        }

        const palette = document.getElementById('color-palette');
        const canvas = document.getElementById('canvas-container');
        const drawingSelection = document.getElementById('drawing-selection');
        if (!palette || !canvas || !drawingSelection) return;

        function loadDrawing(svgContent: string) {
             canvas.innerHTML = svgContent;
             const colorablePaths = canvas.querySelectorAll('.colorable');
             colorablePaths.forEach(path => {
                path.addEventListener('click', (e) => {
                    const target = e.target as SVGElement;
                    target.style.fill = selectedColor;
                });
             });
        }

        drawings.forEach(drawing => {
            const button = document.createElement('button');
            button.className = 'drawing-select-button';
            button.textContent = drawing.name;
            button.addEventListener('click', () => {
                document.querySelectorAll('.drawing-select-button.selected').forEach(b => b.classList.remove('selected'));
                button.classList.add('selected');
                loadDrawing(drawing.svg);
            });
            drawingSelection.appendChild(button);
        });

        colors.forEach(color => {
            const swatch = document.createElement('div');
            swatch.className = 'color-swatch';
            swatch.style.backgroundColor = color;
            swatch.addEventListener('click', () => {
                selectedColor = color;
                document.querySelectorAll('.color-swatch.selected').forEach(s => s.classList.remove('selected'));
                swatch.classList.add('selected');
                if (color.toLowerCase() === '#ffffff') {
                    swatch.style.border = '2px solid #ccc';
                } else {
                    swatch.style.border = '3px solid transparent';
                }
            });
            palette.appendChild(swatch);
        });

        // Select first color
        const firstSwatch = palette.firstChild as HTMLElement;
        if(firstSwatch) firstSwatch.click();
    }

});
