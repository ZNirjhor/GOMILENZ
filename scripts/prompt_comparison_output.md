# Prompt comparison

Run: 2026-12-04T23:42:24.192Z

v2 uses the current full knowledge base and the 14941cf schema without its field descriptions, so the v2 → v3 difference also includes the ward filter and the confidence caps in code.


## PET bottle — Setagaya (世田谷)

### v1 initial (gemini-3.1-flash-lite)

```
In Setagaya Ward, **PET bottles** should be sorted as follows:

### **Category: Recyclables (資源)**

To prepare the PET bottle for collection, please follow these three steps:

1.  **Remove the cap:** The cap goes into the **"Burnable Garbage" (燃やすごみ)** bin.
2.  **Remove the label:** The plastic label goes into the **"Burnable Garbage" (燃やすごみ)** bin.
3.  **Rinse and crush:** Rinse the inside of the bottle with water, then crush it to save space.

**Collection method:**
Put the rinsed, capless, and label-less bottles into the designated **clear or semi-transparent bag** for "Recyclable PET bottles" (or place them in the yellow net/container provided at your designated collection point).

*Note: Please do not put anything other than PET bottles (such as food waste or cigarette butts) inside the bottles.*
```

### v2 refined (gemini-3.1-flash-lite)

```json
{
  "item_name": "PET bottle",
  "materials": [
    "PET plastic"
  ],
  "parts": [
    {
      "part": "Bottle body",
      "category": "resource_pet",
      "category_ja": "資源 ペットボトル",
      "prep_steps": [
        "Remove the cap and label",
        "Rinse the inside with water",
        "Crush to reduce volume"
      ],
      "kb_reference": "Part A4",
      "confidence": "high"
    },
    {
      "part": "Cap and label",
      "category": "burnable",
      "category_ja": "可燃ごみ",
      "prep_steps": [
        "Remove from the bottle"
      ],
      "kb_reference": "Part B (Type 4)",
      "confidence": "high"
    }
  ],
  "warnings": [
    "Only PET bottles for drinks and certain seasonings are collected as resources. Bottles for cooking oil are not PET resources and should go in burnable waste."
  ],
  "not_in_kb": false,
  "follow_up_question": null
}
```

### v3 final (running app)

```json
{
  "result": {
    "item_name": "PET bottle",
    "materials": [
      "PET plastic",
      "plastic cap",
      "plastic film label"
    ],
    "parts": [
      {
        "part": "Bottle body",
        "category": "resource_pet",
        "category_ja": "ペットボトル",
        "prep_steps": [
          "Remove cap and label",
          "Rinse inside with water",
          "Crush bottle",
          "Put out on PET bottle collection day (twice a month) or use supermarket collection boxes"
        ],
        "kb_reference": "Part A4, Part B (Type 4), Part D",
        "kb_tag": "HIGH",
        "confidence": "high"
      },
      {
        "part": "Plastic cap",
        "category": "burnable",
        "category_ja": "可燃ごみ",
        "prep_steps": [
          "Remove from bottle",
          "Put in burnable waste"
        ],
        "kb_reference": "Part B (Type 4), Part D",
        "kb_tag": "HIGH",
        "confidence": "high"
      },
      {
        "part": "Plastic label",
        "category": "burnable",
        "category_ja": "可燃ごみ",
        "prep_steps": [
          "Peel or strip off from bottle",
          "Put in burnable waste"
        ],
        "kb_reference": "Part B (Type 4), Part D",
        "kb_tag": "HIGH",
        "confidence": "high"
      }
    ],
    "warnings": [
      "Only bottles with the PET mark that held beverages or specific seasonings are accepted as PET resources.",
      "Bottles that held cooking oil, non-food contents, or cosmetics are not accepted as PET resources and go into burnable waste."
    ],
    "not_in_kb": false,
    "follow_up_question": null
  },
  "kb_mode": "ward-filter",
  "kb_chars": 14436,
  "kb_total_chars": 49185,
  "kb_sections": [
    "Part A",
    "Part B – Type 4: Setagaya row",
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


## fluorescent tube — Itabashi (板橋)

### v1 initial (gemini-3.1-flash-lite)

```
In **Itabashi Ward**, a fluorescent tube should be sorted as follows:

*   **Category:** **Recyclable Waste (Non-combustible/Hazardous)**
*   **How to dispose:** 
    *   Place the fluorescent tube in the **dedicated collection box** found at designated collection points (usually at public facilities or neighborhood centers) or place it in the designated **"Non-combustible waste" (Fuen-gomi)** transparent/semi-transparent bag. 
    *   **Important:** To prevent breakage, it is recommended to keep it in the original cardboard sleeve or wrap it in paper before putting it in the bag. 

**Note:** If the tube is **broken**, wrap it in thick paper or a bag labeled "Hazardous" (Kiken) to ensure the safety of the collection workers.

If you have a large number of them or are unsure of the specific collection day for your area, you can check the [Itabashi Ward Garbage Sorting App](https://www.city.itabashi.tokyo.jp/bousai/gomi/recycle/1005166.html) or the official website for your specific neighborhood's schedule.
```

### v2 refined (gemini-3.1-flash-lite)

```json
{
  "item_name": "fluorescent tube",
  "materials": [
    "glass",
    "metal",
    "mercury"
  ],
  "parts": [
    {
      "part": "fluorescent tube",
      "category": "non_burnable",
      "category_ja": "不燃ごみ",
      "prep_steps": [
        "Keep in its replacement packaging or wrap securely in paper to prevent breakage",
        "If broken, wrap in thick paper and label as 'キケン' (Danger)"
      ],
      "kb_reference": "Part C (General non-burnable rules / Itabashi item list)",
      "confidence": "high"
    }
  ],
  "warnings": [
    "Handle with care to avoid breakage.",
    "If the tube is broken, wrap it in thick paper, mark it as 'キケン' (Danger), and dispose of it as non-burnable waste."
  ],
  "not_in_kb": false,
  "follow_up_question": null
}
```

### v3 final (running app)

```json
{
  "result": {
    "item_name": "fluorescent tube",
    "materials": [
      "glass",
      "metal",
      "fluorescent coating"
    ],
    "parts": [
      {
        "part": "fluorescent tube",
        "category": "unknown",
        "category_ja": "不明",
        "prep_steps": [
          "Check your ward's waste sorting guide or sorting app to determine whether fluorescent tubes are collected as non-burnable waste, on resource day, or at drop-off points in Itabashi."
        ],
        "kb_reference": "Part D, Part E",
        "kb_tag": "MED",
        "confidence": "low"
      }
    ],
    "warnings": [
      "Fluorescent tubes vary significantly by ward and the specific disposal rule for Itabashi is not covered in the knowledge base.",
      "If broken, wrap safely in thick paper and mark キケン (danger)."
    ],
    "not_in_kb": true,
    "follow_up_question": "Fluorescent tube collection varies across Tokyo wards and the exact rule for Itabashi is not specified in the guide. Please check Itabashi City's waste sorting app or official website to verify the correct bin or drop-off location."
  },
  "kb_mode": "ward-filter",
  "kb_chars": 14063,
  "kb_total_chars": 49185,
  "kb_sections": [
    "Part A",
    "Part B – Type 1: Itabashi row",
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
