
import { useEffect, useState } from "react";

const STORAGE_KEY = "pokedex.quiz.bestScore.v1";
const TOTAL_ROUNDS = 8;

function shuffle(array) {
  const shuffled = [...array];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
}

function createRounds(pokemonPool) {
  const selectedPokemon = shuffle(pokemonPool).slice(0, TOTAL_ROUNDS);

  return selectedPokemon.map(pokemon => {
    const distractors = shuffle(
      pokemonPool.filter(item => item.id !== pokemon.id)
    ).slice(0, 3);

    return {
      pokemon,
      options: shuffle([pokemon, ...distractors])
    };
  });
}

export default function Quiz() {
  const [pokemonPool, setPokemonPool] = useState([]);
  const [rounds, setRounds] = useState([]);

  const [currentRound, setCurrentRound] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);

  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);

  const [bestScore, setBestScore] = useState(() => {
    try {
      return Number(localStorage.getItem(STORAGE_KEY)) || 0;
    } catch {
      return 0;
    }
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchPokemon() {
      try {
        const response = await fetch("https://pokeapi.co/api/v2/pokemon?limit=25");

        if (!response.ok) {
          throw new Error("Failed to fetch Pokémon list.");
        }

        const data = await response.json();

        const details = await Promise.all(
          data.results.map(async pokemon => {
            const response = await fetch(pokemon.url, {
              signal: controller.signal
            });

            if (!response.ok) {
              throw new Error("Failed to fetch Pokémon artwork.");
            }

            return response.json();
          })
        );

        if (!controller.signal.aborted) {
          setPokemonPool(details);
          setRounds(createRounds(details));
        }
      } catch (error) {
        if (error.name !== "AbortError") {
          setError("Unable to load the quiz. Please try again.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchPokemon();

    return () => controller.abort();
  }, []);

  const round = rounds[currentRound];
  const answered = selectedAnswer !== null;

  function handleAnswer(pokemonId) {
    if (answered || !round) return;

    setSelectedAnswer(pokemonId);

    if (pokemonId === round.pokemon.id) {
      const nextScore = score + 1;
      const nextStreak = streak + 1;

      setScore(nextScore);
      setStreak(nextStreak);
      setBestStreak(previous => Math.max(previous, nextStreak));

      if (nextScore > bestScore) {
        setBestScore(nextScore);

        try {
          localStorage.setItem(STORAGE_KEY, String(nextScore));
        } catch {
        }
      }
    } else {
      setStreak(0);
    }
  }

  function handleContinue() {
    if (!answered) return;

    if (currentRound === TOTAL_ROUNDS - 1) {
      setFinished(true);
    } else {
      setCurrentRound(previous => previous + 1);
      setSelectedAnswer(null);
    }
  }

  function playAgain() {
    setRounds(createRounds(pokemonPool));
    setCurrentRound(0);
    setSelectedAnswer(null);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setFinished(false);
  }

  useEffect(() => {
    function handleKeyDown(event) {
      if (loading || finished || !round) return;

      if (!answered && ["1", "2", "3", "4"].includes(event.key)) {
        const index = Number(event.key) - 1;
        const pokemon = round.options[index];

        if (pokemon) {
          handleAnswer(pokemon.id);
        }
      }

      if (answered && event.key === "Enter") {
        handleContinue();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [loading, finished, round, answered, score, streak, bestScore]);

  if (loading) {
    return (
      <p className="py-10 text-center font-semibold">
        Loading Pokémon Quiz...
      </p>
    );
  }

  if (error) {
    return (
      <p className="py-10 text-center font-semibold text-red-600">
        {error}
      </p>
    );
  }

  if (!rounds.length) return null;

  if (finished) {
    const accuracy = Math.round((score / TOTAL_ROUNDS) * 100);

    return (
      <section className="mx-auto max-w-xl rounded-xl border border-stone-300 bg-white p-6 text-center dark:border-slate-700 dark:bg-[#101e36]">
        <h1 className="text-3xl font-bold">Quiz Complete!</h1>

        <p className="mt-3 text-gray-600 dark:text-slate-300">
          You have completed all eight rounds.
        </p>

        <div className="mt-8 grid grid-cols-2 gap-4">
          <div className="rounded-xl bg-stone-100 p-4 dark:bg-[#0b1528]">
            <p className="text-sm text-gray-500 dark:text-slate-400">
              Final Score
            </p>
            <p className="mt-1 text-3xl font-bold">
              {score} / {TOTAL_ROUNDS}
            </p>
          </div>

          <div className="rounded-xl bg-stone-100 p-4 dark:bg-[#0b1528]">
            <p className="text-sm text-gray-500 dark:text-slate-400">
              Accuracy
            </p>
            <p className="mt-1 text-3xl font-bold">
              {accuracy}%
            </p>
          </div>

          <div className="rounded-xl bg-stone-100 p-4 dark:bg-[#0b1528]">
            <p className="text-sm text-gray-500 dark:text-slate-400">
              Best Streak
            </p>
            <p className="mt-1 text-3xl font-bold">
              {bestStreak}
            </p>
          </div>

          <div className="rounded-xl bg-stone-100 p-4 dark:bg-[#0b1528]">
            <p className="text-sm text-gray-500 dark:text-slate-400">
              Best Score
            </p>
            <p className="mt-1 text-3xl font-bold">
              {bestScore} / {TOTAL_ROUNDS}
            </p>
          </div>
        </div>

        <button
          onClick={playAgain}
          className="mt-8 w-full rounded-lg border border-red-600 bg-red-600 px-4 py-3 font-semibold text-white hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
        >
          Play Again
        </button>
      </section>
    );
  }

  const artwork =
    round.pokemon.sprites.other["official-artwork"].front_default ||
    round.pokemon.sprites.front_default;

  const isCorrect = selectedAnswer === round.pokemon.id;

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Pokémon Quiz</h1>
        <p className="mt-2 text-gray-600 dark:text-slate-300">
          Identify the Pokémon from its silhouette.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="rounded-xl border border-stone-300 bg-white p-3 dark:border-slate-700 dark:bg-[#101e36]">
          <p className="text-sm text-gray-500 dark:text-slate-400">
            Score
          </p>
          <p className="text-xl font-bold">{score}</p>
        </div>

        <div className="rounded-xl border border-stone-300 bg-white p-3 dark:border-slate-700 dark:bg-[#101e36]">
          <p className="text-sm text-gray-500 dark:text-slate-400">
            Current Streak
          </p>
          <p className="text-xl font-bold">{streak}</p>
        </div>

        <div className="rounded-xl border border-stone-300 bg-white p-3 dark:border-slate-700 dark:bg-[#101e36]">
          <p className="text-sm text-gray-500 dark:text-slate-400">
            Best Streak
          </p>
          <p className="text-xl font-bold">{bestStreak}</p>
        </div>
      </div>

      <div>
        <div className="mb-2 flex justify-between text-sm font-semibold">
          <span>Round {currentRound + 1} of {TOTAL_ROUNDS}</span>
          <span>{Math.round((currentRound + 1) / TOTAL_ROUNDS * 100)}%</span>
        </div>

        <div className="h-3 overflow-hidden rounded-full bg-stone-200 dark:bg-slate-700">
          <div
            className="h-full rounded-full bg-red-600 transition-all"
            style={{
              width: `${(currentRound + 1) / TOTAL_ROUNDS * 100}%`
            }}
          />
        </div>
      </div>

      <div className="rounded-xl border border-stone-300 bg-white p-5 text-center dark:border-slate-700 dark:bg-[#101e36]">
        <p className="font-semibold">Who is this Pokémon?</p>

        <img
          src={artwork}
          alt={answered ? round.pokemon.name : "Mystery Pokémon silhouette"}
          className={`mx-auto h-56 w-56 object-contain ${
            answered ? "" : "brightness-0"
          }`}
        />

        {answered && (
          <div className={`mt-3 rounded-lg p-3 font-semibold ${
            isCorrect
              ? "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300"
              : "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300"
          }`}>
            {isCorrect
              ? "Correct! Well done."
              : "Incorrect! The correct answer is:"}

            <p className="mt-1 text-xl capitalize">
              {round.pokemon.name}
            </p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {round.options.map((pokemon, index) => {
          const isSelected = selectedAnswer === pokemon.id;
          const isAnswer = pokemon.id === round.pokemon.id;

          let buttonStyle =
            "border-stone-300 bg-white hover:bg-stone-100 dark:border-slate-600 dark:bg-[#101e36] dark:hover:bg-slate-700";

          if (answered && isAnswer) {
            buttonStyle =
              "border-green-600 bg-green-100 text-green-900 dark:bg-green-900/40 dark:text-green-300";
          } else if (answered && isSelected) {
            buttonStyle =
              "border-red-600 bg-red-100 text-red-900 dark:bg-red-900/40 dark:text-red-300";
          }

          return (
            <button
              key={pokemon.id}
              onClick={() => handleAnswer(pokemon.id)}
              disabled={answered}
              className={`rounded-xl border p-4 text-left font-semibold capitalize transition-colors disabled:cursor-default ${buttonStyle}`}
            >
              <span className="mr-3 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-stone-200 text-sm dark:bg-slate-700">
                {index + 1}
              </span>

              {pokemon.name}

              {answered && isAnswer && (
                <span className="float-right">✓</span>
              )}

              {answered && isSelected && !isAnswer && (
                <span className="float-right">✕</span>
              )}
            </button>
          );
        })}
      </div>

      {answered && (
        <div className="text-center">
          <button
            onClick={handleContinue}
            className="w-full rounded-lg border border-red-600 bg-red-600 px-4 py-3 font-semibold text-white hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 sm:w-auto sm:min-w-48"
          >
            {currentRound === TOTAL_ROUNDS - 1
              ? "View Results"
              : "Next Round"}
          </button>

          <p className="mt-2 text-sm text-gray-500 dark:text-slate-400">
            Press Enter to continue
          </p>
        </div>
      )}

      {!answered && (
        <p className="text-center text-sm text-gray-500 dark:text-slate-400">
          Press 1, 2, 3 or 4 to select an answer.
        </p>
      )}
    </section>
  );
}
