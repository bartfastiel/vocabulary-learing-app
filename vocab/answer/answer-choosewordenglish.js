// vocab/answer/answer-choosewordenglish.js
//
// Grid-based answer layout with immersive feedback.
// - 3-column layout: left label | word | right area (button/empty)
// - If user is wrong, correct row shows "Richtig:" and a "Nächste Frage" button.
// - Only correct row remains clickable afterwards.
//

import { playVoice } from "../../core/audio.js";
import "./elements/next-button.js";

class VocabAnswerChooseWordEnglish extends HTMLElement {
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
        const correct = this.word.en;
        const wrong = this.shuffle(this.vocabulary.filter(v => v.en !== correct))
            .slice(0, 3)
            .map(v => v.en);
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
          background-color: #ffb347; /* <<< Hauptfarbe für gesamte Zeile */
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
          background: transparent; /* <<< keine Farbe mehr pro Zelle */
          font-size: 1.05rem;
        }

        .left {
          border-radius: 8px 0 0 8px;
          font-weight: bold;
          color: white;
        }

        .middle {
          /* leer, Textzelle bleibt transparent */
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

        .right button.next-inline:active {
          transform: scale(0.98);
        }
</style>

      <div class="options"></div>
    `;

        const optionsDiv = this.shadowRoot.querySelector(".options");

        options.forEach(opt => {
            const row = document.createElement("div");
            row.className = "option-row";

            const left = document.createElement("div");
            left.className = "cell left";
            left.textContent = "";

            const middle = document.createElement("div");
            middle.className = "cell middle";
            middle.textContent = opt;

            const right = document.createElement("div");
            right.className = "cell right";

            row.append(left, middle, right);
            optionsDiv.appendChild(row);

            row.onclick = () => {
                const isCorrect = opt === correct;
                row.classList.add(isCorrect ? "correct" : "wrong");

                (isCorrect ? this.soundCorrect : this.soundWrong).play();
                this.updatePoints(isCorrect ? +1 : -1);
                this.updateStreak(isCorrect);
                playVoice(this.word.en);

                // Disable all rows temporarily
                const allRows = Array.from(optionsDiv.children);

                if (isCorrect) {
                    allRows.forEach(r => {
                        r.classList.add("disabled");
                        r.style.pointerEvents = "none";
                    });
                    // short delay before next
                    setTimeout(() => {
                        this.dispatchEvent(
                            new CustomEvent("answered", { bubbles: true, detail: { correct: true } })
                        );
                    }, 600);
                } else {
                    // mark all wrong rows as disabled
                    options
                        .map((o, i)=> ({ o, i }))
                        .filter(({ o }) => o !== correct)
                        .forEach(({ i }) => {
                            const r = allRows[i];
                            r.classList.add("disabled");
                            r.style.pointerEvents = "none";
                        });

                    // find correct row and make it active with feedback
                    const correctRow = allRows.find(r =>
                        r.querySelector(".middle").textContent === correct
                    );
                    if (correctRow) {
                        correctRow.classList.add("correct");
                        correctRow.querySelector(".left").textContent = "Richtig:";
                        correctRow.dataset.isFeedback = "true";

                        const rightCell = correctRow.querySelector(".right");
                        rightCell.innerHTML = `<button class="next-inline">Nächste<br>Frage</button>`;

                        // Correct row stays clickable (entire row triggers next)
                        correctRow.onclick = () => {
                            this.dispatchEvent(
                                new CustomEvent("answered", { bubbles: true, detail: { correct: false } })
                            );
                        };
                    }
                }
            };
        });
    }
}

customElements.define("vocab-answer-choosewordenglish", VocabAnswerChooseWordEnglish);
