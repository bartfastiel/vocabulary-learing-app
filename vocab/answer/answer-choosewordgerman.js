// vocab/answer/answer-choosewordgerman.js
//
// German version of choose-word answer mode
// Same 3-column feedback logic as English version
// but checks and displays German words instead of English.
//

import { playVoice } from "../../core/audio.js";
import "./elements/next-button.js";

class VocabAnswerChooseWordGerman extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: "open" });
    }

    set data({ word, vocabulary, soundCorrect, soundWrong, updatePoints, updateStreak }) {
        this.word = word;
        this.vocabulary = vocabulary;
        this.soundCorrect = soundCorrect;
        this.soundWrong = soundWrong;
        this.updatePoints = updatePoints;
        this.updateStreak = updateStreak;
        this.render();
    }

    shuffle(arr) {
        return arr.sort(() => Math.random() - 0.5);
    }

    render() {
        const correct = this.word.de;
        const wrong = this.shuffle(
            this.vocabulary.filter(v => v.de !== correct).slice(0, 3).map(v => v.de)
        );
        const options = this.shuffle([correct, ...wrong]);

        this.shadowRoot.innerHTML = `
      <style>
        .options {
          display: flex;
          flex-direction: column;
          gap: 0.6rem;
          margin-top: 1rem;
        }

        .option-row {
          display: grid;
          grid-template-columns: 30% 1fr 30%;
          border-radius: 8px;
          overflow: hidden;
          cursor: pointer;
          transition: transform 0.15s ease, box-shadow 0.2s ease;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
          background-color: #ffb347;
        }
        .option-row:hover {
          transform: scale(1.02);
          box-shadow: 0 3px 8px rgba(0,0,0,0.15);
        }

        .option-row.disabled {
          pointer-events: none;
          opacity: 0.7;
          transform: none !important;
          box-shadow: none !important;
        }

        .cell {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 0.9rem;
          background: transparent;
          font-size: 1.05rem;
        }

        .left {
          border-radius: 8px 0 0 8px;
          font-weight: bold;
          color: white;
        }

        .right {
          border-radius: 0 8px 8px 0;
          padding: 0;
        }

        .option-row.correct {
          background-color: #81c784 !important;
          color: white;
          font-weight: bold;
        }

        .option-row.wrong {
          background-color: #e57373 !important;
          color: white;
        }

        .right button.next-inline {
          all: unset;
          display: block;
          width: 100%;
          background: #26c6da;
          color: white;
          font-size: 0.9rem;
          padding: 0.6rem 0.9rem;
          border-radius: 0 8px 8px 0;
          cursor: pointer;
          transition: background 0.2s, transform 0.15s;
          text-align: center;
        }
        .right button.next-inline:hover {
          background: #00acc1;
          transform: scale(1.05);
        }
      </style>

      <div class="options"></div>
    `;

        const optionsDiv = this.shadowRoot.querySelector(".options");

        const createRow = (word) => {
            const row = document.createElement("div");
            row.className = "option-row";
            const left = document.createElement("div");
            left.className = "cell left";
            const middle = document.createElement("div");
            middle.className = "cell middle";
            middle.textContent = word;
            const right = document.createElement("div");
            right.className = "cell right";
            row.append(left, middle, right);
            return row;
        };

        const rows = options.map(createRow);
        rows.forEach(r => optionsDiv.appendChild(r));

        rows.forEach(row => {
            row.onclick = () => {
                // Feedback-Phase: klicken erlaubt nur auf die korrekte Zeile
                if (row.dataset.isFeedback === "true") {
                    this.dispatchEvent(
                        new CustomEvent("answered", { bubbles: true, detail: { correct: row.dataset.wasCorrect === "true" } })
                    );
                    return;
                }

                const chosen = row.querySelector(".middle").textContent;
                const isCorrect = chosen === correct;

                row.classList.add(isCorrect ? "correct" : "wrong");
                (isCorrect ? this.soundCorrect : this.soundWrong).play();
                this.updatePoints(isCorrect ? +1 : -1);
                this.updateStreak(isCorrect);

                playVoice(this.word.en);

                const allRows = Array.from(rows);

                // falsche deaktivieren
                options
                    .map((o, i) => ({ o, i }))
                    .filter(({ o }) => o !== correct)
                    .forEach(({ i }) => {
                        const r = allRows[i];
                        r.classList.add("disabled");
                        r.style.pointerEvents = "none";
                    });

                // richtige Zeile
                const correctRow = allRows.find(
                    r => r.querySelector(".middle").textContent === correct
                );

                if (correctRow) {
                    correctRow.classList.add("correct");
                    correctRow.querySelector(".left").textContent = "Richtig:";
                    correctRow.dataset.isFeedback = "true";
                    correctRow.dataset.wasCorrect = String(isCorrect);

                    const rightCell = correctRow.querySelector(".right");
                    rightCell.innerHTML = `<button class="next-inline">Nächste<br>Frage</button>`;

                    correctRow.onclick = () => {
                        this.dispatchEvent(
                            new CustomEvent("answered", { bubbles: true, detail: { correct: isCorrect } })
                        );
                    };
                }
            };
        });
    }
}

customElements.define("vocab-answer-choosewordgerman", VocabAnswerChooseWordGerman);
