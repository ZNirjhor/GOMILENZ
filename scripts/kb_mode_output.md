
## plastic clothes hanger with a metal hook — Ota (大田) — mode: ward-filter

Run: 2026-12-04T23:55:04.635Z

```json
{
  "result": {
    "item_name": "plastic clothes hanger with a metal hook",
    "materials": [
      "plastic",
      "metal"
    ],
    "parts": [
      {
        "part": "entire hanger (as mixed materials)",
        "category": "burnable",
        "category_ja": "可燃ごみ",
        "prep_steps": [
          "If you cannot remove the metal hook, the entire item must be discarded as burnable waste."
        ],
        "kb_reference": "Part B (Common plastic edge cases)",
        "kb_tag": "HIGH",
        "confidence": "high"
      }
    ],
    "warnings": [
      "Ota is a strict plastic-only ward. Plastic items with metal, screws, or rubber attached cannot be disposed of as plastic resources."
    ],
    "not_in_kb": false,
    "follow_up_question": "If you can easily remove the metal hook, the plastic part can be disposed of as plastic (資源プラスチック) and the metal part as non-burnable waste (不燃ごみ). Would you like to confirm if you can separate them?"
  },
  "kb_mode": "ward-filter",
  "kb_chars": 14061,
  "kb_total_chars": 49185,
  "kb_sections": [
    "Part A",
    "Part B – Type 1: Ota row",
    "Part B – Common plastic edge cases",
    "C1. Spray cans and cassette gas cylinders",
    "C2. Rechargeable batteries and devices with built-in batteries",
    "C3. Lighters",
    "Part D",
    "Part E",
    "Part F"
  ]
}
```


## plastic toothbrush — Chuo (中央) — mode: ward-filter

Run: 2026-12-04T23:55:07.806Z

```json
{
  "result": {
    "item_name": "plastic toothbrush",
    "materials": [
      "plastic"
    ],
    "parts": [
      {
        "part": "toothbrush",
        "category": "burnable",
        "category_ja": "燃やすごみ",
        "prep_steps": [
          "Place directly in the burnable waste bag."
        ],
        "kb_reference": "Part B (Type 3)",
        "kb_tag": "HIGH",
        "confidence": "high"
      }
    ],
    "warnings": [],
    "not_in_kb": false,
    "follow_up_question": null
  },
  "kb_mode": "ward-filter",
  "kb_chars": 16825,
  "kb_total_chars": 49185,
  "kb_sections": [
    "Part A",
    "Part B – Type 3: Chuo row",
    "Part B – Common plastic edge cases",
    "C1. Spray cans and cassette gas cylinders",
    "C2. Rechargeable batteries and devices with built-in batteries",
    "C3. Lighters",
    "C7. Chuo",
    "Part D",
    "Part E",
    "Part F"
  ]
}
```

## plastic clothes hanger with a metal hook — Ota (大田) — mode: full

Run: 2026-12-04T23:56:06.373Z

```json
{
  "result": {
    "item_name": "plastic clothes hanger with a metal hook",
    "materials": [
      "plastic",
      "metal"
    ],
    "parts": [
      {
        "part": "hanger body (plastic)",
        "category": "burnable",
        "category_ja": "可燃ごみ",
        "prep_steps": [
          "Remove the metal hook if possible",
          "Discard in burnable waste as it cannot be sorted into plastic recycling due to mixed materials"
        ],
        "kb_reference": "Part B (Type 1) - Ota",
        "kb_tag": "HIGH",
        "confidence": "high"
      },
      {
        "part": "metal hook",
        "category": "non_burnable",
        "category_ja": "不燃ごみ",
        "prep_steps": [
          "Detach from the plastic part if possible",
          "Place in the non-burnable waste bin"
        ],
        "kb_reference": "Part A3",
        "kb_tag": "HIGH",
        "confidence": "high"
      }
    ],
    "warnings": [
      "Ota's plastic recycling requires items to be 100% plastic with no metal or rubber attached. Hangers with metal hooks are not accepted as plastic resources."
    ],
    "not_in_kb": false,
    "follow_up_question": "If the item is over 30 cm in length, it must be disposed of as oversized waste (粗大ごみ). Is the hanger larger than 30 cm?"
  },
  "kb_mode": "full",
  "kb_chars": 49185,
  "kb_total_chars": 49185,
  "kb_sections": [
    "Part A",
    "Part B",
    "Part C",
    "Part D",
    "Part E",
    "Part F"
  ]
}
```


## plastic toothbrush — Chuo (中央) — mode: full

Run: 2026-12-04T23:56:08.750Z

```json
{
  "result": {
    "item_name": "plastic toothbrush",
    "materials": [
      "plastic"
    ],
    "parts": [
      {
        "part": "toothbrush",
        "category": "burnable",
        "category_ja": "燃やすごみ",
        "prep_steps": [
          "Ensure the toothbrush is clean.",
          "Put in a clear or semi-transparent bag for burnable waste."
        ],
        "kb_reference": "Part B (Type 3)",
        "kb_tag": "HIGH",
        "confidence": "high"
      }
    ],
    "warnings": [
      "In Chuo Ward, all plastic products that do not carry the 'プラ' (packaging) mark must be disposed of as burnable waste (燃やすごみ)."
    ],
    "not_in_kb": false,
    "follow_up_question": null
  },
  "kb_mode": "full",
  "kb_chars": 49185,
  "kb_total_chars": 49185,
  "kb_sections": [
    "Part A",
    "Part B",
    "Part C",
    "Part D",
    "Part E",
    "Part F"
  ]
}
```
