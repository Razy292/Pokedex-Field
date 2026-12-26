import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import typeColors from "./typeColors";

const pokemonTypes = [
  "normal", "fire", "water", "electric", "grass", "ice",
  "fighting", "poison", "ground", "flying", "psychic", "bug",
  "rock", "ghost", "dragon", "dark", "steel", "fairy"
];

const statNames = [
  ["hp", "HP"],
  ["attack", "Attack"],
  ["defense", "Defense"],
  ["special-attack", "Sp. Attack"],
  ["special-defense", "Sp. Defense"],
  ["speed", "Speed"]
];

function getBST(pokemon) {
  return pokemon.stats.reduce(
    (total, stat) => total + stat.base_stat,
    0
  );
}

function getMultiplier(attackingType, defendingTypes, typeChart) {
  const relations = typeChart[attackingType];

  if (!relations) return 1;

  let multiplier = 1;

  defendingTypes.forEach(type => {
    if (relations.no_damage_to.includes(type)) {
      multiplier *= 0;
    } else if (relations.double_damage_to.includes(type)) {
      multiplier *= 2;
    } else if (relations.half_damage_to.includes(type)) {
      multiplier *= 0.5;
    }
  });

  return multiplier;
}

function TypeBadges({ types }) {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      {types.map(type => {
        const name = type.type.name;

        return (
          <span
            key={name}
            className={`rounded-full px-3 py-1 text-sm font-semibold capitalize text-white ${
              typeColors[name] || "bg-gray-500"
            }`}
          >
            {name}
          </span>
        );
      })}
    </div>
  );
}

function MatchupProfile({ pokemon, typeChart, loading }) {
  if (loading) {
    return (
      <p className="mt-3 text-sm text-gray-500 dark:text-slate-400">
        Loading type matchups...
      </p>
    );
  }

  if (!pokemon || !typeChart) return null;

  const defendingTypes = pokemon.types.map(
    type => type.type.name
  );

  const matchups = pokemonTypes.map(type => ({
    type,
    multiplier: getMultiplier(type, defendingTypes, typeChart)
  }));

  const weaknesses = matchups.filter(item => item.multiplier > 1);
  const resistances = matchups.filter(
    item => item.multiplier > 0 && item.multiplier < 1
  );
  const immunities = matchups.filter(item => item.multiplier === 0);

  function renderGroup(title, items, emptyText) {
    return (
      <div className="mt-4">
        <h4 className="font-semibold">{title}</h4>

        {items.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-2">
            {items.map(item => (
              <span
                key={item.type}
                className={`rounded-full px-3 py-1 text-sm font-semibold capitalize text-white ${
                  typeColors[item.type] || "bg-gray-500"
                }`}
              >
                {item.type} ({item.multiplier}×)
              </span>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-sm text-gray-500 dark:text-slate-400">
            {emptyText}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="mt-5">
      <h3 className="text-lg font-bold">Type Matchups</h3>

      {renderGroup("Weak to", weaknesses, "No weaknesses")}
      {renderGroup("Resistant to", resistances, "No resistances")}
      {renderGroup("Immune to", immunities, "No immunities")}
    </div>
  );
}

function PokemonPanel({ pokemon, side, options, onChange, typeChart, loadingTypes }) {
  if (!pokemon) return null;

  const artwork =
    pokemon.sprites.other["official-artwork"].front_default;

  return (
    <section className="min-w-0 rounded-xl border border-stone-300 bg-white p-4 dark:border-slate-700 dark:bg-[#101e36]">
      <label
        htmlFor={`${side}-pokemon`}
        className="font-semibold"
      >
        {side === "left" ? "First Pokémon" : "Second Pokémon"}
      </label>

      <select
        id={`${side}-pokemon`}
        value={pokemon.id}
        onChange={event => onChange(event.target.value)}
        className="mt-2 w-full rounded-lg border border-stone-300 bg-white p-2 text-gray-900 dark:border-slate-600 dark:bg-[#0b1528] dark:text-white"
      >
        {options.map(option => (
          <option key={option.id} value={option.id}>
            #{String(option.id).padStart(3, "0")} — {option.name}
          </option>
        ))}
      </select>

      <div className="mt-4 text-center">
        <p className="text-sm font-semibold text-gray-500 dark:text-slate-400">
          #{String(pokemon.id).padStart(3, "0")}
        </p>

        <img
          src={artwork}
          alt={pokemon.name}
          className="mx-auto h-40 w-40 object-contain"
        />

        <h2 className="text-2xl font-bold capitalize">
          {pokemon.name}
        </h2>

        <div className="mt-3">
          <TypeBadges types={pokemon.types} />
        </div>

        <p className="mt-4 font-semibold">
          Base Stat Total: {getBST(pokemon)}
        </p>
      </div>

      <MatchupProfile
        pokemon={pokemon}
        typeChart={typeChart}
        loading={loadingTypes}
      />
    </section>
  );
}

export default function Compare({ team = [] }) {
  const [searchParams, setSearchParams] = useSearchParams();

  const leftId = Number(searchParams.get("left")) || 1;
  const rightId = Number(searchParams.get("right")) || 25;

  const [options, setOptions] = useState([]);
  const [leftPokemon, setLeftPokemon] = useState(null);
  const [rightPokemon, setRightPokemon] = useState(null);
  const [typeChart, setTypeChart] = useState({});
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingPokemon, setLoadingPokemon] = useState(true);
  const [loadingTypes, setLoadingTypes] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchOptions() {
      try {
        const response = await fetch(
          "https://pokeapi.co/api/v2/pokemon?limit=151"
        );

        if (!response.ok) {
          throw new Error("Unable to load Pokémon list.");
        }

        const data = await response.json();

        const sample = data.results.map((pokemon, index) => ({
          id: index + 1,
          name: pokemon.name
        }));

        const combined = [...sample];

        team.forEach(pokemon => {
          if (!combined.some(item => item.id === pokemon.id)) {
            combined.push({
              id: pokemon.id,
              name: pokemon.name
            });
          }
        });

        combined.sort((a, b) => a.id - b.id);
        setOptions(combined);
      } catch (error) {
        if (error.name !== "AbortError") {
          setError("Unable to load Pokémon choices. Please try again.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingOptions(false);
        }
      }
    }

    fetchOptions();

    return () => controller.abort();
  }, [team]);

  useEffect(() => {
    const validIds = new Set(options.map(pokemon => pokemon.id));

    if (options.length === 0) return;

    let nextLeft = validIds.has(leftId) ? leftId : options[0].id;
    let nextRight = validIds.has(rightId) ? rightId : options[1]?.id;

    if (nextLeft === nextRight) {
      nextRight = options.find(item => item.id !== nextLeft)?.id;
    }

    if (nextRight === undefined) return;

    if (nextLeft !== leftId || nextRight !== rightId) {
      setSearchParams({
        left: String(nextLeft),
        right: String(nextRight)
      }, { replace: true });
    }
  }, [options, leftId, rightId, setSearchParams]);

  useEffect(() => {
    if (options.length === 0 || leftId === rightId) return;

    const controller = new AbortController();

    async function fetchSelectedPokemon() {
      setLoadingPokemon(true);
      setError("");

      try {
        async function fetchPokemon(id) {
          const existing = team.find(item => item.id === id);

          if (existing) return existing;

          const response = await fetch(
            `https://pokeapi.co/api/v2/pokemon/${id}`
          );

          if (!response.ok) {
            throw new Error("Unable to load selected Pokémon.");
          }

          return response.json();
        }

        const [left, right] = await Promise.all([
          fetchPokemon(leftId),
          fetchPokemon(rightId)
        ]);

        setLeftPokemon(left);
        setRightPokemon(right);
      } catch (error) {
        if (error.name !== "AbortError") {
          setError("Unable to load the selected Pokémon.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingPokemon(false);
        }
      }
    }

    fetchSelectedPokemon();

    return () => controller.abort();
  }, [leftId, rightId, options, team]);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchTypeChart() {
      try {
        const results = await Promise.all(
          pokemonTypes.map(async type => {
            const response = await fetch(
              `https://pokeapi.co/api/v2/type/${type}`,
              { signal: controller.signal }
            );

            if (!response.ok) {
              throw new Error("Unable to load type information.");
            }

            const data = await response.json();

            return [type, data.damage_relations];
          })
        );

        setTypeChart(Object.fromEntries(results));
      } catch (error) {
        if (error.name !== "AbortError") {
          setError("Unable to load type effectiveness.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingTypes(false);
        }
      }
    }

    fetchTypeChart();

    return () => controller.abort();
  }, []);

  function updateSelection(side, value) {
    const nextLeft = side === "left" ? value : String(leftId);
    const nextRight = side === "right" ? value : String(rightId);

    setSearchParams({
      left: nextLeft,
      right: nextRight
    });
  }

  function swapPokemon() {
    setSearchParams({
      left: String(rightId),
      right: String(leftId)
    });
  }

  if (loadingOptions || loadingPokemon) {
    return <p className="py-8">Loading comparison...</p>;
  }

  if (error) {
    return <p className="py-8 text-red-600">{error}</p>;
  }

  if (!leftPokemon || !rightPokemon) {
    return <p className="py-8">Unable to display comparison.</p>;
  }

  const leftBST = getBST(leftPokemon);
  const rightBST = getBST(rightPokemon);

  let totalMessage = "Both Pokémon have the same base stat total.";

  if (leftBST > rightBST) {
    totalMessage = `${leftPokemon.name} has the higher base stat total.`;
  } else if (rightBST > leftBST) {
    totalMessage = `${rightPokemon.name} has the higher base stat total.`;
  }

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Compare Pokémon</h1>
        <p className="mt-2 text-gray-600 dark:text-slate-300">
          Compare base stats and defensive type matchups.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <PokemonPanel
          pokemon={leftPokemon}
          side="left"
          options={options.filter(item => item.id !== rightId)}
          onChange={value => updateSelection("left", value)}
          typeChart={typeChart}
          loadingTypes={loadingTypes}
        />

        <PokemonPanel
          pokemon={rightPokemon}
          side="right"
          options={options.filter(item => item.id !== leftId)}
          onChange={value => updateSelection("right", value)}
          typeChart={typeChart}
          loadingTypes={loadingTypes}
        />
      </div>

      <div className="flex justify-center">
        <button
          onClick={swapPokemon}
          className="rounded-lg border border-stone-300 bg-white px-5 py-2 font-semibold text-gray-900 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 dark:border-slate-600 dark:bg-[#101e36] dark:text-white dark:hover:bg-slate-700"
        >
          Swap Pokémon
        </button>
      </div>

      <section className="rounded-xl border border-stone-300 bg-white p-4 dark:border-slate-700 dark:bg-[#101e36]">
        <h2 className="text-2xl font-bold">Base Stat Comparison</h2>

        <div className="mt-6 space-y-5">
          {statNames.map(([key, label]) => {
            const leftValue = leftPokemon.stats.find(
              stat => stat.stat.name === key
            ).base_stat;

            const rightValue = rightPokemon.stats.find(
              stat => stat.stat.name === key
            ).base_stat;

            return (
              <div
                key={key}
                className="grid grid-cols-[1fr_auto_1fr] items-center gap-3"
              >
                <div className="flex items-center justify-end gap-2">
                  <span className={`w-8 text-right font-bold ${
                    leftValue > rightValue ? "text-red-600 dark:text-red-400" : ""
                  }`}>
                    {leftValue}
                  </span>

                  <div className="h-4 w-full max-w-48 overflow-hidden rounded-full bg-stone-200 dark:bg-slate-700">
                    <div
                      className={`ml-auto h-full rounded-full ${
                        leftValue > rightValue
                          ? "bg-red-600"
                          : "bg-slate-400"
                      }`}
                      style={{ width: `${leftValue / 255 * 100}%` }}
                    />
                  </div>
                </div>

                <span className="w-20 text-center text-sm font-semibold">
                  {label}
                </span>

                <div className="flex items-center gap-2">
                  <div className="h-4 w-full max-w-48 overflow-hidden rounded-full bg-stone-200 dark:bg-slate-700">
                    <div
                      className={`h-full rounded-full ${
                        rightValue > leftValue
                          ? "bg-red-600"
                          : "bg-slate-400"
                      }`}
                      style={{ width: `${rightValue / 255 * 100}%` }}
                    />
                  </div>

                  <span className={`w-8 font-bold ${
                    rightValue > leftValue ? "text-red-600 dark:text-red-400" : ""
                  }`}>
                    {rightValue}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 border-t border-stone-300 pt-4 dark:border-slate-600">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-lg font-bold">
            <p className="text-right">{leftBST}</p>
            <p className="text-center text-sm">Total</p>
            <p>{rightBST}</p>
          </div>

          <p className="mt-3 text-center text-sm font-semibold text-red-700 dark:text-red-400">
            {totalMessage}
          </p>
        </div>
      </section>
    </section>
  );
}
