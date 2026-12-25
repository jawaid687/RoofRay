import type { ArticleSource } from '../articles';

export const TASKS: ArticleSource[] = [
  {
    slug: 'choose-a-goal',
    en: {
      title: 'Choose a goal',
      summary: 'What each of the four automatic layouts tries to do.',
      body: `
| Goal | What it does | Choose it when |
| Best value | Aims to cover 88% of your yearly use | You are not sure. It is the starting choice. |
| Cover my use | Uses the fewest panels that cover the whole year’s use | You want to offset the full bill |
| Most power | Fills every suitable place on the roof | You can use or sell the surplus |
| Lowest cost | Aims at 45% of your use, with 2 to 8 panels | The first payment matters most |

All four begin with the sunniest places and keep the same clear space. If the roof is too small for the goal, RoofRay fills it and tells you what is missing.

## compare | Compare two goals

1. Generate a layout and note the cost and the payback.
2. Go back to **Planner** and choose another goal.
3. Press **Regenerate Solar Layout**.

> The layout follows a simple rule: best places first, stop at the target. It does not search for the shortest payback, so the four results are starting points to adjust.`,
    },
    bn: {
      title: 'একটি লক্ষ্য বাছুন',
      summary: 'চারটি স্বয়ংক্রিয় বিন্যাসের কোনটি কী করতে চায়।',
      body: `
| লক্ষ্য | যা করে | কখন বাছবেন |
| সবচেয়ে লাভজনক | বার্ষিক ব্যবহারের 88% মেটানোর চেষ্টা করে | নিশ্চিত না হলে। শুরুতে এটিই বাছাই করা থাকে। |
| আমার চাহিদা মেটান | সবচেয়ে কম প্যানেলে পুরো বছরের ব্যবহার মেটায় | পুরো বিল কমাতে চাইলে |
| সবচেয়ে বেশি বিদ্যুৎ | ছাদের সব উপযুক্ত জায়গা ভরে | বাড়তি বিদ্যুৎ ব্যবহার বা বিক্রি করতে পারলে |
| সবচেয়ে কম খরচ | ব্যবহারের 45% ধরে 2 থেকে 8টি প্যানেল | শুরুর খরচ কমানো জরুরি হলে |

চারটিই সবচেয়ে রোদেলা জায়গা থেকে শুরু করে এবং একই পরিমাণ জায়গা খালি রাখে। লক্ষ্যের তুলনায় ছাদ ছোট হলে RoofRay ছাদ ভরে দেয় এবং কতটা বাকি তা জানায়।

## compare | দুটি লক্ষ্য তুলনা করুন

1. একটি বিন্যাস তৈরি করে খরচ ও খরচ ওঠার সময় লিখে রাখুন।
2. **প্ল্যানার**-এ ফিরে অন্য লক্ষ্য বাছুন।
3. **সোলার লেআউট পুনরায় তৈরি করুন** চাপুন।

> নিয়মটি সহজ: আগে ভালো জায়গা, লক্ষ্য পূরণ হলে থামা। সবচেয়ে কম সময়ে খরচ ওঠার বিন্যাস এটি খোঁজে না। তাই চারটি ফলকে শুরু হিসেবে নিন, তারপর বদলান।`,
    },
  },
  {
    slug: 'place-by-hand',
    en: {
      title: 'Place panels by hand',
      summary: 'Add, move, turn and remove panels in Manual Studio.',
      body: `
Use a computer with a mouse. On a touch screen you can place panels and fill an area, but you cannot drag a panel that is already there.

## open | Open Manual Studio

1. Switch from **Simple** to **Advanced** at the top.
2. Choose a building.
3. Open the **Manual Studio** tab.

## do | What you can do

| To do this | Use |
| Add one panel | **Place Panel**, then click the roof |
| Fill part of the roof | **Fill Selected Zone**, then drag over the area |
| Add a panel at the sunniest free place | **Place at Best Location** |
| See the sunniest free places | **Show Best Spots** |
| Move a panel | **Select / Move**, then drag it |
| Select several panels | Hold Shift and click each one |
| Turn the selected panels | Q, E or T |
| Remove the selected panels | Delete |
| Undo or redo | Ctrl+Z, or Ctrl+Shift+Z |

## rules | When a panel will not go down

A panel must be 0.8 m from the edge and 0.5 m from equipment, and it cannot overlap another. A shady place gives a warning, but you may still use it.

The energy and money figures follow each change. Switching back to Simple keeps your layout.`,
    },
    bn: {
      title: 'হাতে প্যানেল বসান',
      summary: 'ম্যানুয়াল স্টুডিওতে প্যানেল যোগ করুন, সরান, ঘোরান ও মুছুন।',
      body: `
মাউসসহ কম্পিউটার ব্যবহার করুন। টাচ স্ক্রিনে প্যানেল বসানো ও একটি অংশ ভরা যায়, কিন্তু বসানো প্যানেল টেনে সরানো যায় না।

## open | ম্যানুয়াল স্টুডিও খুলুন

1. উপরে **সহজ** থেকে **উন্নত**-এ যান।
2. একটি ভবন বাছুন।
3. **ম্যানুয়াল স্টুডিও** ট্যাব খুলুন।

## do | যা যা করতে পারেন

| যা করতে চান | যা ব্যবহার করবেন |
| একটি প্যানেল যোগ | **প্যানেল বসান**, তারপর ছাদে ক্লিক |
| ছাদের একটি অংশ ভরা | **অঞ্চল পূর্ণ করুন**, তারপর সেই অংশের উপর টানুন |
| সবচেয়ে রোদেলা খালি জায়গায় প্যানেল | **সেরা স্থানে প্যানেল বসান** |
| সবচেয়ে রোদেলা খালি জায়গা দেখা | **সেরা স্থান দেখুন** |
| প্যানেল সরানো | **নির্বাচন / সরানো**, তারপর টানুন |
| কয়েকটি প্যানেল বাছা | Shift চেপে প্রতিটিতে ক্লিক |
| বাছাই করা প্যানেল ঘোরানো | Q, E বা T |
| বাছাই করা প্যানেল মোছা | Delete |
| পূর্বাবস্থা বা পুনরাবৃত্তি | Ctrl+Z, বা Ctrl+Shift+Z |

## rules | প্যানেল না বসলে

প্যানেল কিনারা থেকে 0.8 মিটার ও যন্ত্রপাতি থেকে 0.5 মিটার দূরে থাকতে হবে, আর অন্য প্যানেলের উপর উঠতে পারবে না। ছায়াময় জায়গায় সতর্কবার্তা আসে, তবু বসানো যায়।

প্রতিটি বদলে বিদ্যুৎ ও টাকার হিসাব বদলায়। সহজ মোডে ফিরলেও বিন্যাস থেকে যায়।`,
    },
  },
  {
    slug: 'your-prices',
    en: {
      title: 'Use your own prices',
      summary: 'Replace the starting prices with the ones from your bill and your quotation.',
      body: `
The starting prices are assumptions. Two numbers of your own make the answer much more useful: what you pay for a unit, and what an installer asks for a kW.

## find | Find your numbers

- **Electricity price:** divide the energy charge on your bill by the units used.
- **Cost per kW:** divide the quotation by the size of the system in kW. If fees are listed apart, leave them out here.

## set | Set them

1. Switch to **Advanced** and make a layout.
2. Open **Economics**.
3. Open **Change prices and rates**.
4. Type your price, cost per kW, permit fee and export credit.

Payback changes at once. Taka and dollars keep separate prices. The reset button brings back the starting values.

> No payback shown? RoofRay leaves it blank when the price or the cost is missing or the saving is close to zero.`,
    },
    bn: {
      title: 'নিজের দাম ব্যবহার করুন',
      summary: 'শুরুর দামের জায়গায় আপনার বিল ও দরপত্রের দাম বসান।',
      body: `
শুরুর দামগুলো অনুমান। নিজের দুটি সংখ্যা দিলে উত্তর অনেক বেশি কাজে লাগে: এক ইউনিটে কত দেন, আর ইনস্টলার প্রতি kW-এ কত চান।

## find | সংখ্যাগুলো বের করুন

- **বিদ্যুতের দাম:** বিলের এনার্জি চার্জকে ব্যবহার করা ইউনিট দিয়ে ভাগ করুন।
- **প্রতি kW খরচ:** দরপত্রের মোট দামকে সিস্টেমের kW দিয়ে ভাগ করুন। ফি আলাদা লেখা থাকলে এখানে ধরবেন না।

## set | বসিয়ে দিন

1. **উন্নত** মোডে গিয়ে একটি বিন্যাস তৈরি করুন।
2. **অর্থনীতি** খুলুন।
3. **দাম ও হার বদলান** খুলুন।
4. বিদ্যুতের দাম, প্রতি kW খরচ, পারমিট ফি ও গ্রিডে দেওয়া বিদ্যুতের মূল্য লিখুন।

খরচ ওঠার সময় সঙ্গে সঙ্গে বদলায়। টাকা ও ডলারের দাম আলাদা থাকে। রিসেট চাপলে শুরুর মান ফিরে আসে।

> খরচ ওঠার সময় দেখা যাচ্ছে না? দাম বা খরচ না থাকলে, অথবা সাশ্রয় প্রায় শূন্য হলে RoofRay ঘরটি খালি রাখে।`,
    },
  },
  {
    slug: 'report',
    en: {
      title: 'Print the report',
      summary: 'One page to give an owner, an installer or a bank.',
      body: `
## make | Make it

1. Finish a layout.
2. Press **Report** at the top.
3. Press **Print / Save PDF**. In your browser’s print window choose a printer, or choose to save as PDF.

The report is one A4 page, in the language you are using.

## inside | What is on it

- The monthly bill now and with solar
- Cost, upkeep, payback and the 20-year result
- A roof plan to scale, with the panels
- Electricity made in each month
- Next steps, and space for an installer’s details and signature

Advanced mode adds losses, yield per kW and the method. It also has **Copy data**, which copies the figures as JSON for a spreadsheet or another program.

> A notice on the report means something needs attention, for example that weather data was missing or that settings changed after the layout was made. Fix it before you hand the page over.`,
    },
    bn: {
      title: 'রিপোর্ট ছাপান',
      summary: 'মালিক, ইনস্টলার বা ব্যাংককে দেওয়ার মতো এক পাতা।',
      body: `
## make | তৈরি করুন

1. একটি বিন্যাস শেষ করুন।
2. উপরে **রিপোর্ট** চাপুন।
3. **প্রিন্ট / PDF সংরক্ষণ** চাপুন। ব্রাউজারের প্রিন্ট জানালায় প্রিন্টার বাছুন, অথবা PDF হিসেবে রাখুন।

রিপোর্টটি একটি A4 পাতা, আপনি যে ভাষায় দেখছেন সেই ভাষায়।

## inside | এতে যা থাকে

- এখনকার ও সোলারসহ মাসিক বিল
- খরচ, রক্ষণাবেক্ষণ, খরচ ওঠার সময় ও ২০ বছরের ফল
- প্যানেলসহ মাপ অনুযায়ী ছাদের নকশা
- প্রতি মাসের বিদ্যুৎ উৎপাদন
- পরের ধাপ, আর ইনস্টলারের তথ্য ও স্বাক্ষরের জায়গা

উন্নত মোডে ক্ষতির হিসাব, প্রতি kW উৎপাদন ও পদ্ধতিও থাকে। সেখানে **তথ্য কপি** দিয়ে স্প্রেডশিট বা অন্য প্রোগ্রামের জন্য JSON আকারে হিসাব কপি করা যায়।

> রিপোর্টে কোনো বিজ্ঞপ্তি থাকলে কিছু একটা দেখার আছে, যেমন আবহাওয়ার তথ্য পাওয়া যায়নি, বা বিন্যাস তৈরির পর সেটিং বদলেছে। কাউকে দেওয়ার আগে ঠিক করে নিন।`,
    },
  },
  {
    slug: 'before-you-buy',
    en: {
      title: 'Before you buy',
      summary: 'What a site visit, an engineer and your electricity company must confirm.',
      body: `
RoofRay helps you ask better questions. It cannot answer these. Take the list to at least two installers.

## roof | About the roof

- Can the structure carry the panels, the frames and a storm wind?
- Will the fixings damage the waterproofing, and who repairs it?
- Is there safe access for cleaning and for the fire service?
- Do tenants or neighbours have rights over this roof?

## shade | About shade

- Which trees, signs, wires and tanks throw shade that a model may miss?
- Is a taller building planned next door?

## system | About the system

- Which panels and inverter, with what warranty, and who honours it here?
- How is earthing and lightning protection done?
- What yearly kWh does the installer promise, and on what basis?

## papers | About the papers

- Will the electricity company approve net metering for this connection?
- What is the full price, with fees, taxes and upkeep?

> If a quotation promises much more than about 1,300 kWh a year per kW in Dhaka, ask how it was worked out.`,
    },
    bn: {
      title: 'কেনার আগে',
      summary: 'সাইট জরিপ, প্রকৌশলী ও বিদ্যুৎ কোম্পানির কাছ থেকে যা নিশ্চিত করতে হবে।',
      body: `
RoofRay আপনাকে ভালো প্রশ্ন করতে সাহায্য করে। নিচেরগুলোর উত্তর সে দিতে পারে না। তালিকাটি অন্তত দুজন ইনস্টলারকে দেখান।

## roof | ছাদ নিয়ে

- কাঠামো কি প্যানেল, ফ্রেম ও ঝড়ের বাতাসের চাপ নিতে পারবে?
- বসানোর সময় ছাদের পানিরোধী স্তর নষ্ট হবে কি না, হলে কে সারাবে?
- পরিষ্কার ও ফায়ার সার্ভিসের জন্য নিরাপদ পথ আছে?
- এই ছাদে ভাড়াটিয়া বা প্রতিবেশীর কোনো অধিকার আছে?

## shade | ছায়া নিয়ে

- কোন গাছ, সাইনবোর্ড, তার বা ট্যাংকের ছায়া মডেলে বাদ পড়তে পারে?
- পাশে কি আরও উঁচু ভবন হওয়ার কথা আছে?

## system | সিস্টেম নিয়ে

- কোন প্যানেল ও ইনভার্টার, কত দিনের ওয়ারেন্টি, আর এখানে সেই দায় কে নেবে?
- আর্থিং ও বজ্রপাত থেকে সুরক্ষা কীভাবে হবে?
- ইনস্টলার বছরে কত kWh-এর কথা দিচ্ছেন, আর কিসের ভিত্তিতে?

## papers | কাগজপত্র নিয়ে

- এই সংযোগে বিদ্যুৎ কোম্পানি নেট মিটারিং অনুমোদন দেবে?
- ফি, কর ও রক্ষণাবেক্ষণসহ মোট দাম কত?

> ঢাকায় প্রতি kW-এ বছরে 1,300 kWh-এর অনেক বেশি কেউ কথা দিলে জিজ্ঞেস করুন হিসাবটি কীভাবে করা।`,
    },
  },
];
