import type { ArticleSource } from '../articles';

export const REFERENCE: ArticleSource[] = [
  {
    slug: 'method',
    en: {
      title: 'The method, step by step',
      summary: 'How RoofRay gets from the position of the sun to kWh and money.',
      body: `
Every figure comes from ordinary program code that runs in your browser. The same inputs give the same result each time.

## sun | 1. Where the sun is

RoofRay uses the published NOAA solar equations. They give the sun’s height and compass direction for a latitude, a longitude, a date and a local time, with a correction for the bending of light near the horizon.

## shade | 2. Which points are in shade

The roof is divided into cells of about 0.8 m. The example roof has {cells}. From the middle of each cell a straight line runs toward the sun. If it meets a building, a parapet or a piece of equipment, the cell has no direct sun at that moment.

## sky | 3. How much open sky a cell sees

On a cloudy day most light comes from the whole sky. RoofRay sends up to 384 lines from each cell to all parts of the sky and counts how many are free. Light from the sky is reduced by that share. The sky is treated as equally bright all over.

## year | 4. Adding up a year

The 15th of each month stands for the month. The sun is checked every 30 minutes from 04:30 to 20:30, whenever it is up, which is about 290 moments a year in Dhaka.

## weather | 5. Local weather

NASA POWER supplies long-term monthly averages of total and diffuse sunlight, air temperature and wind. They are turned from a flat surface to the tilt of the panels, 10° on a flat roof or the roof’s own slope, with a small share of light reflected from the ground.

## energy | 6. From light to electricity

$ monthly kWh = kW × light on the panel × glass × temperature × 0.86

| Part | How it is found |
| Light on the panel | kWh for each m² in the month, after shade and sky |
| Glass | Loss at flat angles, by the Martin–Ruiz formula with a coefficient of 0.16 |
| Temperature | Panel heat by the Faiman formula: air temperature + sunlight ÷ (26.9 + 6.2 × wind). Output falls 0.35% for each degree above 25 °C |
| 0.86 | What is left after 14% for cables, inverter, mismatch, dust and ageing |

## layout | 7. Placing the panels

Possible places are ranked by their yearly sun. RoofRay takes them from the top until the [goal](/docs/choose-a-goal) is met.

## money | 8. Money and CO₂

The sums are in [Bill, savings and payback](/docs/money). Avoided CO₂ is the yearly kWh times the grid’s emission factor.

## ai | Where the AI comes in

Only after all this. The advisor receives the finished figures, your question and up to three short reference texts, and writes an explanation. Its wording is not checked by the model above, so trust the figures on the screen over a figure in a chat.`,
    },
    bn: {
      title: 'পদ্ধতি, ধাপে ধাপে',
      summary: 'সূর্যের অবস্থান থেকে kWh ও টাকার হিসাবে RoofRay কীভাবে পৌঁছায়।',
      body: `
প্রতিটি হিসাব আসে আপনার ব্রাউজারে চলা সাধারণ প্রোগ্রাম কোড থেকে। একই তথ্যে প্রতিবার একই ফল।

## sun | ১. সূর্য কোথায়

RoofRay NOAA-এর প্রকাশিত সৌর সমীকরণ ব্যবহার করে। অক্ষাংশ, দ্রাঘিমাংশ, তারিখ ও স্থানীয় সময় থেকে সূর্যের উচ্চতা ও দিক পাওয়া যায়। দিগন্তের কাছে আলো বেঁকে যাওয়াটাও ধরা হয়।

## shade | ২. কোন বিন্দুতে ছায়া

ছাদকে প্রায় 0.8 মিটারের ঘরে ভাগ করা হয়। নমুনা ছাদে ঘর {cells}টি। প্রতিটি ঘরের মাঝখান থেকে সূর্যের দিকে একটি সোজা রেখা যায়। পথে ভবন, প্যারাপেট বা যন্ত্রপাতি পড়লে সেই মুহূর্তে ঘরটিতে সরাসরি রোদ নেই।

## sky | ৩. একটি ঘর কতটা খোলা আকাশ দেখে

মেঘলা দিনে বেশির ভাগ আলো আসে পুরো আকাশ থেকে। RoofRay প্রতিটি ঘর থেকে আকাশের সব দিকে সর্বোচ্চ 384টি রেখা টানে এবং কতগুলো বাধাহীন তা গোনে। আকাশের আলো সেই অনুপাতে কমে। পুরো আকাশ সমান উজ্জ্বল ধরা হয়।

## year | ৪. পুরো বছরের যোগফল

প্রতি মাসের ১৫ তারিখ পুরো মাসের প্রতিনিধি। সূর্য থাকা অবস্থায় ভোর 04:30 থেকে রাত 20:30 পর্যন্ত 30 মিনিট পরপর পরীক্ষা হয়, ঢাকায় বছরে প্রায় 290টি মুহূর্ত।

## weather | ৫. স্থানীয় আবহাওয়া

NASA POWER থেকে আসে মোট ও বিক্ষিপ্ত সূর্যালোক, বাতাসের তাপমাত্রা ও গতির দীর্ঘমেয়াদি মাসিক গড়। সমতল থেকে প্যানেলের ঢালের জন্য তা বদলে নেওয়া হয় (সমতল ছাদে 10°, ঢালু ছাদে ছাদের নিজের ঢাল), সঙ্গে মাটি থেকে প্রতিফলিত সামান্য আলো।

## energy | ৬. আলো থেকে বিদ্যুৎ

$ মাসের kWh = kW × প্যানেলে পড়া আলো × কাচ × তাপমাত্রা × ০.৮৬

| অংশ | যেভাবে বের হয় |
| প্যানেলে পড়া আলো | ছায়া ও আকাশের হিসাবের পর মাসে প্রতি বর্গমিটারে kWh |
| কাচ | হেলে পড়া আলোর ক্ষতি, Martin–Ruiz সূত্রে, সহগ 0.16 |
| তাপমাত্রা | Faiman সূত্রে প্যানেলের তাপ: বাতাসের তাপমাত্রা + সূর্যালোক ÷ (26.9 + 6.2 × বাতাসের গতি)। 25 °C-এর উপরে প্রতি ডিগ্রিতে উৎপাদন 0.35% কমে |
| 0.86 | তার, ইনভার্টার, অমিল, ধুলা ও বয়সের জন্য 14% বাদ দিয়ে যা থাকে |

## layout | ৭. প্যানেল বসানো

সম্ভাব্য জায়গাগুলো সারা বছরের রোদ অনুযায়ী সাজানো হয়। [লক্ষ্য](/docs/choose-a-goal) পূরণ হওয়া পর্যন্ত RoofRay উপর থেকে একে একে নেয়।

## money | ৮. টাকা ও CO₂

টাকার হিসাব আছে [বিল, সাশ্রয় ও খরচ ওঠার সময়](/docs/money) লেখায়। এড়ানো CO₂ হলো বার্ষিক kWh গুণ গ্রিডের নিঃসরণ হার।

## ai | এআই কোথায় আসে

এসবের পরে। উপদেষ্টা পায় তৈরি হিসাব, আপনার প্রশ্ন ও সর্বোচ্চ তিনটি ছোট তথ্যসূত্র, তারপর ব্যাখ্যা লেখে। তার লেখা উপরের মডেল দিয়ে যাচাই করা হয় না। তাই চ্যাটের সংখ্যার চেয়ে পর্দার হিসাবকে বেশি বিশ্বাস করুন।`,
    },
  },
  {
    slug: 'assumptions',
    en: {
      title: 'Assumptions and sources',
      summary: 'Every value RoofRay starts with, and which ones you can change.',
      body: `
## example | The example on this site

{panels} panels of {watt} W, {kw} kW in all, on the sample building Apex Lofts & Residences in Dhaka, using {use} kWh a month. The estimate is about {annual} kWh a year, {cost} to install, about {payback} years to pay back and about {co2} tonnes of CO₂ a year.

## money | Prices

| Value | Bangladesh | Elsewhere | Can you change it? |
| Electricity price per kWh | BERC slab rates, June 2026, with 5% VAT | $0.165 | Yes, as one flat price |
| Cost per kW | ৳54,400 | $1,850 | Yes |
| Fixed fee | ৳40,000 | $2,400 | Yes |
| Credit for surplus power | ৳10.50 per kWh to February 2030, then 50% of that | 50% of the price | Yes |
| Grid emission factor, kg CO₂ per kWh | 0.62 | 0.42 | Yes |

Prices can be changed in Advanced mode. In Bangladesh the cost per kW is panels at ৳22 a watt, an inverter at ৳18,400 per kW and mounting at ৳14,000 per kW, mid-range Dhaka supplier prices from September 2026. The fixed fee covers installation and the net meter. Surplus power earns ৳10.50 a unit for systems installed by 28 February 2027, under the 2025 net-metering incentive.

## system | The system

| Value | Setting | Can you change it? |
| Panel | 400 W, 1.13 × 1.72 m, 20.6% efficient, a typical product rather than a real one | No |
| Tilt | 10° on a flat roof, the slope itself on a sloped roof | No |
| Direction | Flat roof: south in the northern half of the world, north in the southern. Sloped roof: the way the slope faces | No |
| Losses | 14% | No |
| Edge, equipment | 0.8 m, 0.5 m | No |
| Parapet | 0.35 m high, 0.2 m thick | No |

## later | Later years

| Value | Setting |
| Ageing | 0.5% a year |
| Upkeep | 1% of the cost a year |
| New inverter | Year 10, 12% of the cost |

Price rises, inflation, loans, tax and subsidies are not included.

## sources | Sources

- Sun position: [NOAA Solar Calculator](https://gml.noaa.gov/grad/solcalc/)
- Weather: [NASA POWER](https://power.larc.nasa.gov/)
- Comparison: [PVGIS, European Commission](https://re.jrc.ec.europa.eu/pvg_tools/en/)
- Home electricity rates quoted in these pages: the Bangladesh Energy Regulatory Commission order for bills from June 2026`,
    },
    bn: {
      title: 'অনুমান ও উৎস',
      summary: 'RoofRay যেসব মান দিয়ে শুরু করে, আর কোনগুলো বদলানো যায়।',
      body: `
## example | এই সাইটের নমুনা

ঢাকার নমুনা ভবন Apex Lofts & Residences-এ {watt} ওয়াটের {panels}টি প্যানেল, মোট {kw} kW, মাসে {use} kWh ব্যবহার। হিসাবে বছরে প্রায় {annual} kWh, স্থাপনে {cost}, খরচ উঠতে প্রায় {payback} বছর, আর বছরে প্রায় {co2} টন CO₂ কম।

## money | দাম

| মান | বাংলাদেশ | অন্যত্র | বদলানো যায়? |
| প্রতি kWh বিদ্যুতের দাম | বিইআরসি ধাপভিত্তিক দর, জুন ২০২৬, ৫% ভ্যাটসহ | $0.165 | হ্যাঁ, একটি দর হিসেবে |
| প্রতি kW খরচ | ৳54,400 | $1,850 | হ্যাঁ |
| নির্দিষ্ট ফি | ৳40,000 | $2,400 | হ্যাঁ |
| বাড়তি বিদ্যুতের মূল্য | ফেব্রুয়ারি ২০৩০ পর্যন্ত প্রতি kWh ৳10.50, এরপর তার 50% | দামের 50% | হ্যাঁ |
| গ্রিডের নিঃসরণ হার, প্রতি kWh-এ কেজি CO₂ | 0.62 | 0.42 | হ্যাঁ |

দাম বদলানো যায় উন্নত মোডে। বাংলাদেশে প্রতি kW খরচ মানে প্রতি ওয়াট ৳22 দরে প্যানেল, প্রতি kW ৳18,400 দরে ইনভার্টার আর প্রতি kW ৳14,000 দরে মাউন্টিং, ঢাকার সরবরাহকারীদের সেপ্টেম্বর ২০২৬-এর মাঝামাঝি দাম। নির্দিষ্ট ফিতে আছে স্থাপন ও নেট মিটার। ২৮ ফেব্রুয়ারি ২০২৭-এর মধ্যে বসানো সিস্টেমের বাড়তি বিদ্যুৎ ২০২৫ সালের নেট মিটারিং প্রণোদনায় প্রতি ইউনিট ৳10.50 পায়।

## system | সিস্টেম

| মান | সেটিং | বদলানো যায়? |
| প্যানেল | 400 ওয়াট, 1.13 × 1.72 মিটার, দক্ষতা 20.6%, আসল পণ্য নয়, সাধারণ একটি নমুনা | না |
| ঢাল | সমতল ছাদে 10°, ঢালু ছাদে ছাদের ঢাল | না |
| দিক | সমতল ছাদে: পৃথিবীর উত্তর ভাগে দক্ষিণমুখী, দক্ষিণ ভাগে উত্তরমুখী। ঢালু ছাদে: ঢালের দিক | না |
| ক্ষতি | 14% | না |
| কিনারা, যন্ত্রপাতি | 0.8 মিটার, 0.5 মিটার | না |
| প্যারাপেট | 0.35 মিটার উঁচু, 0.2 মিটার পুরু | না |

## later | পরের বছরগুলো

| মান | সেটিং |
| বয়সজনিত ক্ষতি | বছরে 0.5% |
| রক্ষণাবেক্ষণ | বছরে খরচের 1% |
| নতুন ইনভার্টার | দশম বছরে, খরচের 12% |

দাম বাড়া, মুদ্রাস্ফীতি, ঋণ, কর ও ভর্তুকি ধরা নেই।

## sources | উৎস

- সূর্যের অবস্থান: [NOAA Solar Calculator](https://gml.noaa.gov/grad/solcalc/)
- আবহাওয়া: [NASA POWER](https://power.larc.nasa.gov/)
- তুলনা: [PVGIS, ইউরোপীয় কমিশন](https://re.jrc.ec.europa.eu/pvg_tools/en/)
- এই পাতাগুলোয় বাসার বিদ্যুতের দাম: জুন ২০২৬-এর বিল থেকে কার্যকর বাংলাদেশ এনার্জি রেগুলেটরি কমিশনের আদেশ`,
    },
  },
  {
    slug: 'limits',
    en: {
      title: 'Limits',
      summary: 'What the model leaves out, and which way each gap pushes the answer.',
      body: `
Read this before you rely on a figure. The comparison with PVGIS is on the [accuracy page](/accuracy).

| Left out | Effect on the estimate |
| Bypass diodes and strings: part-shade can stop more than the shaded area | Real output can be lower |
| Real trees, wires, signs and temporary objects | Real output can be lower |
| Shade that one panel throws on another | Real output can be a little lower |
| Hours lost to load-shedding | Real output can be lower |
| Stepped home rates, demand charge and VAT | Real saving can be higher or lower |
| Use at night, when panels make nothing | Real saving can be lower without net metering |
| A battery | Neither its cost nor its benefit is counted |

## place | Limits of place

The 30 sample buildings stand in one invented neighbourhood: eight larger ones with flat roofs and 22 houses, most with sloped roofs. Trees are counted as solid shapes. Changing the city changes the sun and the weather, not the buildings. You cannot enter your own roof.

## time | Limits of time

The day is checked from 04:30 to 20:30, so very long summer days far from the equator lose a little evening sun.

## clear-sky | When weather is missing

If NASA POWER cannot be reached, RoofRay uses a cloudless sky and shows a notice. That estimate is too high. Try again later before you use it.

## proof | What has not been proven

RoofRay has not been compared with a metered solar system. The comparison with PVGIS covers yearly totals on unshaded panels, not shaded roofs and not single months.`,
    },
    bn: {
      title: 'সীমাবদ্ধতা',
      summary: 'মডেলে কী বাদ আছে, আর প্রতিটি ফাঁক উত্তরকে কোন দিকে ঠেলে।',
      body: `
কোনো হিসাবের উপর ভরসা করার আগে এটি পড়ুন। PVGIS-এর সঙ্গে তুলনা আছে [নির্ভুলতার পাতায়](/accuracy)।

| যা বাদ | হিসাবে প্রভাব |
| বাইপাস ডায়োড ও স্ট্রিং: আংশিক ছায়ায় ছায়ার চেয়ে বেশি অংশ বন্ধ হতে পারে | আসল উৎপাদন কম হতে পারে |
| আসল গাছ, তার, সাইনবোর্ড ও অস্থায়ী জিনিস | আসল উৎপাদন কম হতে পারে |
| এক প্যানেলের ছায়া আরেক প্যানেলে | আসল উৎপাদন সামান্য কম হতে পারে |
| লোডশেডিংয়ে নষ্ট হওয়া সময় | আসল উৎপাদন কম হতে পারে |
| ধাপে ধাপে বাড়া দাম, ডিমান্ড চার্জ ও ভ্যাট | আসল সাশ্রয় বেশি বা কম হতে পারে |
| রাতের ব্যবহার, যখন প্যানেল কিছু তৈরি করে না | নেট মিটারিং না থাকলে আসল সাশ্রয় কম হতে পারে |
| ব্যাটারি | খরচ বা সুবিধা কোনোটিই ধরা নেই |

## place | জায়গার সীমা

৩০টি নমুনা ভবন একটি কাল্পনিক পাড়ায়: সমতল ছাদের আটটি বড় ভবন ও ২২টি বাড়ি, যার বেশির ভাগের ছাদ ঢালু। গাছকে নিরেট আকার ধরা হয়। শহর বদলালে সূর্য ও আবহাওয়া বদলায়, ভবন বদলায় না। নিজের ছাদ যোগ করা যায় না।

## time | সময়ের সীমা

দিন পরীক্ষা হয় 04:30 থেকে 20:30 পর্যন্ত। তাই বিষুবরেখা থেকে দূরে গ্রীষ্মের খুব লম্বা দিনে সন্ধ্যার কিছু রোদ বাদ পড়ে।

## clear-sky | আবহাওয়ার তথ্য না থাকলে

NASA POWER-এ পৌঁছানো না গেলে RoofRay মেঘহীন আকাশ ধরে এবং একটি বিজ্ঞপ্তি দেখায়। সেই হিসাব বেশি আসে। ব্যবহার করার আগে পরে আবার চেষ্টা করুন।

## proof | যা প্রমাণিত নয়

মিটার বসানো কোনো আসল সোলার সিস্টেমের সঙ্গে RoofRay মিলিয়ে দেখা হয়নি। PVGIS-এর সঙ্গে তুলনা শুধু ছায়াহীন প্যানেলের বার্ষিক মোটের, ছায়াময় ছাদ বা আলাদা মাসের নয়।`,
    },
  },
  {
    slug: 'keys-and-links',
    en: {
      title: 'Keys, gestures and links',
      summary: 'Shortcuts in the planner, and links that open it at a chosen place and time.',
      body: `
## view | Moving the view

| Action | Mouse | Touch |
| Turn | Drag | One finger |
| Zoom | Wheel | Two fingers |
| Slide | Right-button drag | Two fingers |
| Choose a building or panel | Click | Tap |

## keys | Keys

| Key | What it does |
| R | Reset the view |
| H | Show or hide the heatmap |
| Ctrl+Z | Undo |
| Ctrl+Shift+Z or Ctrl+Y | Redo |
| Q, E or T | Turn the selected panels, in Manual Studio |
| Ctrl+A | Select every panel, in Manual Studio |
| Delete | Remove the selected panels, in Manual Studio |
| Left and right arrows | Move the sun 15 minutes, on the day strip |
| Esc | Close a window or cancel a drag |

On a Mac, use Cmd in place of Ctrl.

## links | Links

Add these to the planner’s address to open it as you want. A link does not carry a panel layout. A saved project in the browser keeps its own city.

| Part | Values |
| city | dhaka, chattogram, sylhet, rajshahi, khulna, barishal, rangpur, mymensingh, sf, phx, nyc, lon, syd, tromso |
| building | bldg-1 to bldg-8 |
| date | A date such as 2026-12-21 |
| time | Hour of the day, such as 14.5 for 2:30 pm |
| mode | live, annual or monthly |
| ui | simple or advanced |
| theme | light or dark |
| guide | true, to start the guide |

$ /app?city=dhaka&building=bldg-3&date=2026-12-21&time=12`,
    },
    bn: {
      title: 'কি, স্পর্শ ও লিংক',
      summary: 'প্ল্যানারের শর্টকাট, আর নির্দিষ্ট জায়গা ও সময়ে খোলার লিংক।',
      body: `
## view | দৃশ্য ঘোরানো

| কাজ | মাউস | স্পর্শ |
| ঘোরানো | টানুন | এক আঙুল |
| কাছে বা দূরে | চাকা | দুই আঙুল |
| সরানো | ডান বোতাম চেপে টানুন | দুই আঙুল |
| ভবন বা প্যানেল বাছা | ক্লিক | টোকা |

## keys | কি

| কি | যা করে |
| R | দৃশ্য আগের জায়গায় |
| H | হিটম্যাপ দেখানো বা লুকানো |
| Ctrl+Z | পূর্বাবস্থা |
| Ctrl+Shift+Z বা Ctrl+Y | পুনরাবৃত্তি |
| Q, E বা T | বাছাই করা প্যানেল ঘোরানো, ম্যানুয়াল স্টুডিওতে |
| Ctrl+A | সব প্যানেল বাছা, ম্যানুয়াল স্টুডিওতে |
| Delete | বাছাই করা প্যানেল মোছা, ম্যানুয়াল স্টুডিওতে |
| বাঁ ও ডান তীর | দিনের দাগে সূর্য 15 মিনিট সরানো |
| Esc | জানালা বন্ধ বা টানা বাতিল |

ম্যাকে Ctrl-এর জায়গায় Cmd চাপুন।

## links | লিংক

প্ল্যানারের ঠিকানার শেষে এগুলো যোগ করে পছন্দমতো খুলুন। লিংকে প্যানেলের বিন্যাস যায় না। ব্রাউজারে সংরক্ষিত প্রকল্প থাকলে তার নিজের শহরই থাকে।

| অংশ | মান |
| city | dhaka, chattogram, sylhet, rajshahi, khulna, barishal, rangpur, mymensingh, sf, phx, nyc, lon, syd, tromso |
| building | bldg-1 থেকে bldg-8 |
| date | তারিখ, যেমন 2026-12-21 |
| time | দিনের ঘণ্টা, যেমন দুপুর 2:30-এর জন্য 14.5 |
| mode | live, annual বা monthly |
| ui | simple বা advanced |
| theme | light বা dark |
| guide | true, গাইড শুরু করতে |

$ /app?city=dhaka&building=bldg-3&date=2026-12-21&time=12`,
    },
  },
  {
    slug: 'developers',
    en: {
      title: 'For developers',
      summary: 'Run RoofRay on your own computer, find your way in the code, and call the advisor.',
      body: `
RoofRay is a React and TypeScript app with a Three.js scene. The calculations run in the browser. A small server is needed only for the AI advisor. The code is on [GitHub](https://github.com/jawaid687/RoofRay) under the MIT licence.

## run | Run it

$ git clone https://github.com/jawaid687/RoofRay.git
$ cd RoofRay
$ npm ci
$ npm run dev

Use Node 22.19 or newer. The planner opens at localhost:3000/app and works without any key.

## test | Test it

$ npm test
$ npm run test:worker
$ npx tsc --noEmit -p .
$ npm run build

> Do not run test:gemini, test:integration, test:browser, test:wrangler or test:all without meaning to. With a key set, they can make paid requests to Gemini.

## code | Where things are

| Folder | What it holds |
| src/simulation | Sun position, roof cells, shade, the yearly analysis |
| src/calculations | Energy, money and CO₂ |
| src/optimization | Panel placement |
| src/config/assumptions.ts | Every constant and starting price |
| src/three | The 3D scene |
| src/site | These public pages and articles |
| src/worker | The Cloudflare server |
| tests | Test suites and recorded reference data |

## advisor | The advisor

Set GEMINI_API_KEY on the server to turn it on. GEMINI_MODEL is optional. The key never reaches the browser. Without a key the rest of the app works and the advisor says it is not set up.

| Request | What it returns |
| GET /api/ai/health | Status, model, and whether a key is set |
| POST /api/ai/solar-advisor | A summary, recommendations, risks, assumptions, next steps and sources |

The POST body is JSON and must hold selectedBuilding, energyProfile and location. The limits are 100 KB a request, 30 requests a minute for each address and 500 a day for each server instance. Going over returns 429. A failure at Gemini returns 200 with an error field, so check for it.`,
    },
    bn: {
      title: 'ডেভেলপারদের জন্য',
      summary: 'নিজের কম্পিউটারে RoofRay চালান, কোডে পথ খুঁজুন, আর উপদেষ্টাকে অনুরোধ পাঠান।',
      body: `
RoofRay হলো React ও TypeScript-এ লেখা অ্যাপ, ৩ডি দৃশ্য Three.js-এ। হিসাব চলে ব্রাউজারে। ছোট একটি সার্ভার লাগে শুধু এআই উপদেষ্টার জন্য। কোড আছে [গিটহাবে](https://github.com/jawaid687/RoofRay), MIT লাইসেন্সে।

## run | চালান

$ git clone https://github.com/jawaid687/RoofRay.git
$ cd RoofRay
$ npm ci
$ npm run dev

Node 22.19 বা তার নতুন সংস্করণ ব্যবহার করুন। প্ল্যানার খোলে localhost:3000/app ঠিকানায়, কোনো কি ছাড়াই চলে।

## test | পরীক্ষা করুন

$ npm test
$ npm run test:worker
$ npx tsc --noEmit -p .
$ npm run build

> না বুঝে test:gemini, test:integration, test:browser, test:wrangler বা test:all চালাবেন না। কি দেওয়া থাকলে এগুলো জেমিনিতে টাকা খরচের অনুরোধ পাঠাতে পারে।

## code | কোথায় কী আছে

| ফোল্ডার | যা আছে |
| src/simulation | সূর্যের অবস্থান, ছাদের ঘর, ছায়া, বার্ষিক বিশ্লেষণ |
| src/calculations | বিদ্যুৎ, টাকা ও CO₂ |
| src/optimization | প্যানেল বসানো |
| src/config/assumptions.ts | সব ধ্রুবক ও শুরুর দাম |
| src/three | ৩ডি দৃশ্য |
| src/site | এই পাতা ও লেখাগুলো |
| src/worker | Cloudflare সার্ভার |
| tests | পরীক্ষা ও রেকর্ড করা তুলনার তথ্য |

## advisor | উপদেষ্টা

চালু করতে সার্ভারে GEMINI_API_KEY দিন। GEMINI_MODEL ঐচ্ছিক। কি কখনও ব্রাউজারে যায় না। কি না থাকলে অ্যাপের বাকি সব চলে, আর উপদেষ্টা জানায় যে সে চালু নেই।

| অনুরোধ | যা ফেরত দেয় |
| GET /api/ai/health | অবস্থা, মডেল, আর কি দেওয়া আছে কি না |
| POST /api/ai/solar-advisor | সারাংশ, পরামর্শ, ঝুঁকি, অনুমান, পরের ধাপ ও উৎস |

POST-এর বডি JSON, তাতে selectedBuilding, energyProfile ও location থাকতেই হবে। সীমা: প্রতি অনুরোধে 100 KB, প্রতি ঠিকানা থেকে মিনিটে 30টি, আর প্রতি সার্ভার ইনস্ট্যান্সে দিনে 500টি। বেশি হলে 429 আসে। জেমিনিতে সমস্যা হলে 200-এর সঙ্গে error ঘর আসে, তাই সেটি দেখে নিন।`,
    },
  },
];
