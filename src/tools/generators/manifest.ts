import { textEntry, type ManifestEntry } from "../manifest-helpers";

const TEST = "generators/generators.test.ts";

const GEN_STEPS = [
  "Values are generated as soon as the tool opens.",
  "Adjust length, count and character options in the settings panel; new values appear immediately.",
  "Copy a single value, copy them all, or download them as a text file.",
];

/** Entry for a tool that creates values from options, with no input. */
const gen = (description: string, extra: Partial<ManifestEntry> = {}): ManifestEntry => ({
  test: TEST,
  description,
  accepts: [],
  outputs: ["text"],
  processing: "main",
  privacy: "local",
  preview: true,
  download: true,
  steps: GEN_STEPS,
  ...extra,
});

export const GENERATOR_MANIFEST: Record<string, ManifestEntry> = {
  "password-generator": gen("Create strong random passwords with your choice of length and characters, with an entropy meter.", {
    keywords: ["strong password", "random password"],
  }),
  "passphrase-generator": gen("Create memorable passphrases from the 7,776-word EFF list, like correct-horse-battery-staple.", {
    keywords: ["diceware", "xkcd"],
  }),
  "pin-generator": gen("Create random numeric PINs, skipping easy ones like 1234 and 0000."),
  "random-string": gen("Generate random strings from letters, digits, hex, URL-safe or your own characters."),
  "random-hex": gen("Generate random hexadecimal strings of any byte length."),
  "random-base64": gen("Generate random keys encoded as Base64 or URL-safe Base64."),
  "secret-generator": gen("Generate 128, 256 or 512-bit secrets for API keys, JWT signing and sessions.", {
    keywords: ["api key", "jwt secret", "token"],
  }),
  "uuid-generator": gen("Generate random v4 or time-ordered v7 UUIDs in bulk.", { keywords: ["guid"] }),
  "nanoid-generator": gen("Generate short, URL-safe Nano IDs with a custom length or alphabet."),
  "random-number": gen("Pick random whole numbers in a range, with or without repeats."),
  "lorem-ipsum": gen("Generate lorem ipsum placeholder text by paragraphs, sentences or words.", {
    keywords: ["placeholder", "dummy text"],
    steps: [
      "Choose paragraphs, sentences or words and how many.",
      "Copy the text or download it as a file.",
    ],
  }),
  "random-picker": textEntry(TEST, "Paste a list and pick one or more random winners, each with an equal chance.", {
    keywords: ["raffle", "giveaway", "draw names"],
  }),
};
