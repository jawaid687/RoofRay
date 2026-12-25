import type { ArticleSource } from '../articles';

export const LEARN: ArticleSource[] = [
  {
    slug: 'first-plan',
    en: {
      title: 'Your first plan',
      summary: 'From an empty planner to a first estimate, in a few minutes.',
      body: `
You need a computer with a mouse and an idea of how much electricity the building uses in a month. Your bill shows it as units. One unit is one kWh.

## steps | Make the plan

1. [Open the planner](/app). It starts in Simple mode with Dhaka selected.
2. Under **Building**, choose one of the 30 sample buildings, or click one in the 3D view. The roof check starts by itself.
3. Under **Monthly Consumption**, type the units from your bill, or pick a preset such as Family Home.
4. Under **Goal**, choose what matters most. **Best value** is a good first choice.
5. Press **Generate Solar Layout**. The panels appear on the roof and the **Economics** tab opens.

## read | Read the answer

Look at three things first: how much of the use is covered, what the system costs, and how many years it takes to pay for itself. The example used across this site is {panels} panels, about {annual} kWh a year and about {payback} years.

> The buildings are samples. Pick the one most like yours, and treat the result as a way to learn what matters, not as a quotation.

## next | What to try next

- Drag the sun along the day strip and watch the shadows.
- Change the goal and generate again to compare.
- Open **Solar Buddy** to ask a question about the plan. It explains the figures and does not calculate them.
- Print the [one-page report](/docs/report).`,
    },
    bn: {
      title: 'আপনার প্রথম পরিকল্পনা',
      summary: 'খালি প্ল্যানার থেকে প্রথম হিসাব পর্যন্ত, কয়েক মিনিটে।',
      body: `
দরকার মাউসসহ একটি কম্পিউটার, আর ভবনে মাসে কত বিদ্যুৎ লাগে তার ধারণা। বিলে এটি ইউনিট হিসেবে লেখা থাকে। এক ইউনিট মানে এক kWh।

## steps | পরিকল্পনা করুন

1. [প্ল্যানার খুলুন](/app)। শুরুতে সহজ মোড ও ঢাকা বাছাই করা থাকে।
2. **ভবন** থেকে ৩০টি নমুনা ভবনের একটি বেছে নিন, অথবা ৩ডি দৃশ্যে একটিতে ক্লিক করুন। ছাদ পরীক্ষা নিজে থেকেই শুরু হবে।
3. **মাসিক ব্যবহার**-এ বিলের ইউনিট লিখুন, অথবা পারিবারিক বাড়ির মতো একটি তৈরি মান বাছুন।
4. **লক্ষ্য** থেকে আপনার কাছে যা সবচেয়ে জরুরি তা বাছুন। প্রথমবারের জন্য **সবচেয়ে লাভজনক** ভালো।
5. **স্বয়ংক্রিয় বিন্যাস তৈরি** চাপুন। ছাদে প্যানেল বসবে আর **অর্থনীতি** ট্যাব খুলবে।

## read | উত্তর পড়ুন

প্রথমে তিনটি জিনিস দেখুন: ব্যবহারের কতটা মেটে, কত খরচ, আর খরচ উঠতে কত বছর। এই সাইটের নমুনায় {panels}টি প্যানেল, বছরে প্রায় {annual} kWh, আর প্রায় {payback} বছর।

> ভবনগুলো নমুনা। আপনারটির মতো একটি বেছে নিন। ফলাফল দেখে বুঝুন কোন জিনিসগুলো জরুরি, এটিকে দরপত্র ভাববেন না।

## next | এরপর যা করতে পারেন

- দিনের দাগে সূর্য টেনে ছায়ার নড়াচড়া দেখুন।
- লক্ষ্য বদলে আবার বিন্যাস তৈরি করে তুলনা করুন।
- পরিকল্পনা নিয়ে প্রশ্ন থাকলে **সোলার বন্ধু** খুলুন। সে হিসাব বুঝিয়ে দেয়, হিসাব করে না।
- [এক পাতার রিপোর্ট](/docs/report) ছাপান।`,
    },
  },
  {
    slug: 'solar-words',
    en: {
      title: 'Solar words in plain language',
      summary: 'The ten words you will meet in the planner and in any quotation.',
      body: `
| Word | What it means |
| kW | How strong a system is. Ten panels of 400 W are 4 kW. |
| kWh, or unit | An amount of electricity. A 1 kW heater uses 1 kWh in an hour. Your bill counts these. |
| Capacity | The power of all panels together, in kW, under test conditions. |
| Output, or yield | The kWh the panels make in a month or a year. |
| Tariff | The price of one kWh. |
| Payback | The years until the savings add up to the cost. |
| Tilt | How far a panel leans from flat. RoofRay uses 10° on a flat roof. On a sloped roof the panel follows the slope. |
| Inverter | The box that turns the panels’ current into the kind your home uses. |
| Net metering | An arrangement that credits you for power you send to the grid. |
| Parapet | The low wall around a flat roof. It shades the edge of the roof. |

## mix-up | The usual mix-up

kW is size and kWh is amount. A 10 kW system does not make 10 kWh. In Dhaka each kW of unshaded panels makes roughly 1,300 kWh over a year, and shade lowers that.`,
    },
    bn: {
      title: 'সহজ ভাষায় সোলারের শব্দ',
      summary: 'প্ল্যানারে ও যেকোনো দরপত্রে যে দশটি শব্দ পাবেন।',
      body: `
| শব্দ | অর্থ |
| kW (কিলোওয়াট) | সিস্টেম কত শক্তিশালী। 400 ওয়াটের দশটি প্যানেল মানে 4 kW। |
| kWh বা ইউনিট | বিদ্যুতের পরিমাণ। 1 kW হিটার এক ঘণ্টায় 1 kWh খরচ করে। বিলে এটিই গোনা হয়। |
| ক্ষমতা | পরীক্ষাগারের শর্তে সব প্যানেলের মোট শক্তি, kW-এ। |
| উৎপাদন | প্যানেল মাসে বা বছরে যত kWh তৈরি করে। |
| ট্যারিফ | এক kWh বিদ্যুতের দাম। |
| খরচ ওঠার সময় | যত বছরে সাশ্রয় মোট খরচের সমান হয়। |
| ঢাল | প্যানেল সমতল থেকে কতটা হেলানো। সমতল ছাদে RoofRay ধরে 10°। ঢালু ছাদে প্যানেল ঢাল বরাবর বসে। |
| ইনভার্টার | যে যন্ত্র প্যানেলের বিদ্যুৎকে বাসায় ব্যবহারের উপযোগী করে। |
| নেট মিটারিং | গ্রিডে দেওয়া বিদ্যুতের জন্য মূল্য পাওয়ার ব্যবস্থা। |
| প্যারাপেট | সমতল ছাদের চারপাশের নিচু দেয়াল। এটি ছাদের কিনারায় ছায়া ফেলে। |

## mix-up | যে ভুলটি বেশি হয়

kW হলো আকার, kWh হলো পরিমাণ। 10 kW সিস্টেম মানে 10 kWh নয়। ঢাকায় ছায়াহীন প্রতি kW প্যানেল বছরে মোটামুটি 1,300 kWh তৈরি করে, ছায়া থাকলে কম।`,
    },
  },
  {
    slug: 'shade',
    en: {
      title: 'Sun and shade',
      summary: 'Why one part of a roof earns more than another, and how to see it.',
      body: `
In Dhaka the noon sun is almost overhead in June and only about 43° high in December. Low sun makes long shadows, so a neighbour that does no harm in summer can cover your roof in winter.

!siteplan

## who | What throws shade

RoofRay counts the other buildings and houses, the equipment on their roofs, the trees, the equipment on the chosen roof and the low wall around it. On a sloped roof, one side can also shade another.

## see | See it in the planner

1. Choose a building.
2. Drag the sun along the day strip, or press **Play Day**.
3. Drag along the year strip to compare June with December.
4. Open **View settings** and set the heatmap to **Live** for this moment, or to the yearly view for the whole year.

## colours | What the colours mean

The yearly colours run from red, the least sunny spot on this roof, to green, the sunniest. Grey is equipment and the space kept clear around it. On the example roof the worst spot gets {lowest}% of the sun of the best.

!yearplan

> Colours compare spots on one roof. Red here may still be better than green on a darker roof. Use the kWh figures to compare buildings.`,
    },
    bn: {
      title: 'রোদ ও ছায়া',
      summary: 'ছাদের এক অংশ কেন অন্য অংশের চেয়ে বেশি আয় করে, আর তা কীভাবে দেখবেন।',
      body: `
ঢাকায় জুনের দুপুরে সূর্য প্রায় মাথার উপরে, ডিসেম্বরে মাত্র প্রায় 43° উঁচুতে। সূর্য নিচু হলে ছায়া লম্বা হয়। তাই গরমে যে পাশের ভবন ক্ষতি করে না, শীতে সেটিই আপনার ছাদ ঢেকে দিতে পারে।

!siteplan

## who | কী কী ছায়া ফেলে

RoofRay হিসাবে ধরে অন্য ভবন ও বাড়ি, তাদের ছাদের যন্ত্রপাতি, গাছ, বাছাই করা ছাদের যন্ত্রপাতি ও চারপাশের নিচু দেয়াল। ঢালু ছাদে এক পাশ অন্য পাশেও ছায়া ফেলতে পারে।

## see | প্ল্যানারে দেখুন

1. একটি ভবন বাছুন।
2. দিনের দাগে সূর্য টানুন, অথবা **দিন সিমুলেশন** চাপুন।
3. বছরের দাগে টেনে জুন ও ডিসেম্বর তুলনা করুন।
4. **ভিউ সেটিংস** খুলে এই মুহূর্তের জন্য হিটম্যাপ **লাইভ** করুন, আর পুরো বছরের জন্য বার্ষিক ভিউ বাছুন।

## colours | রঙের অর্থ

বার্ষিক রঙে লাল মানে এই ছাদের সবচেয়ে কম রোদের জায়গা, সবুজ মানে সবচেয়ে বেশি। ধূসর মানে যন্ত্রপাতি ও তার চারপাশে খালি রাখা জায়গা। নমুনা ছাদে সবচেয়ে খারাপ জায়গা পায় সেরাটির {lowest}% রোদ।

!yearplan

> রঙ শুধু একটি ছাদের ভেতরে তুলনা করে। এখানকার লাল জায়গা অন্য ছাদের সবুজের চেয়েও ভালো হতে পারে। ভবনের সঙ্গে ভবনের তুলনায় kWh দেখুন।`,
    },
  },
  {
    slug: 'roof-space',
    en: {
      title: 'How many panels fit',
      summary: 'What takes up roof space, and why a layout may leave empty areas.',
      body: `
A 400 W panel measures 1.13 × 1.72 m, a little under 2 m². The usable roof is smaller than the whole roof because some of it must stay clear.

!panelplan

## clear | What stays clear

- 0.8 m along every edge, for walking and wind.
- 0.5 m around each piece of equipment.
- 0.15 to 0.25 m between panels, in automatic layouts.

These are RoofRay’s own settings. Your installer may need more space, for a fire route or for cleaning.

## empty | Why some sunny space stays empty

The automatic layout stops when it reaches your goal, so a small use needs few panels. It also skips any place where part of a panel would get less than 60% of the sun of an open roof. To use the whole roof, choose **Most power**. To decide for yourself, [place panels by hand](/docs/place-by-hand).

> A roof that holds the panels on a drawing may not hold their weight. Ask an engineer about the structure.`,
    },
    bn: {
      title: 'কতটি প্যানেল ধরে',
      summary: 'ছাদের জায়গা কিসে যায়, আর বিন্যাসে কেন খালি জায়গা থাকে।',
      body: `
400 ওয়াটের একটি প্যানেলের মাপ 1.13 × 1.72 মিটার, 2 বর্গমিটারের একটু কম। কিছু অংশ খালি রাখতে হয় বলে ব্যবহারযোগ্য ছাদ পুরো ছাদের চেয়ে ছোট।

!panelplan

## clear | যা খালি থাকে

- প্রতিটি কিনারায় 0.8 মিটার, হাঁটা ও বাতাসের কথা ভেবে।
- প্রতিটি যন্ত্রের চারপাশে 0.5 মিটার।
- স্বয়ংক্রিয় বিন্যাসে প্যানেলের মাঝে 0.15 থেকে 0.25 মিটার।

এগুলো RoofRay-এর নিজের সেটিং। আগুনের সময় চলাচল বা পরিষ্কারের জন্য আপনার ইনস্টলারের আরও জায়গা লাগতে পারে।

## empty | রোদেলা জায়গাও কেন খালি থাকে

লক্ষ্য পূরণ হলেই স্বয়ংক্রিয় বিন্যাস থামে, তাই ব্যবহার কম হলে প্যানেলও কম। প্যানেলের কোনো অংশ খোলা ছাদের 60%-এর কম রোদ পেলে সেই জায়গাও বাদ যায়। পুরো ছাদ কাজে লাগাতে **সবচেয়ে বেশি বিদ্যুৎ** বাছুন। নিজে ঠিক করতে চাইলে [হাতে প্যানেল বসান](/docs/place-by-hand)।

> নকশায় প্যানেল ধরলেই ছাদ তার ভার নিতে পারবে, এমন নয়। কাঠামো নিয়ে প্রকৌশলীর সঙ্গে কথা বলুন।`,
    },
  },
  {
    slug: 'money',
    en: {
      title: 'Bill, savings and payback',
      summary: 'How solar changes the bill, and how RoofRay counts the years to payback.',
      body: `
Panels save money in two ways. Power you use yourself is power you do not buy. Power left over can go to the grid, for a credit if you have an agreement.

## sum | The sum RoofRay does

1. Cost = a fixed fee + the price per kW × the size of the system.
2. Yearly saving = kWh you use yourself × the electricity price + surplus kWh × half that price.
3. Payback = cost ÷ the first year’s saving.

For the example roof: {cost} ÷ about {savings} a year is about {payback} years.

## simple | Why it is called simple payback

It leaves out cleaning, repairs, ageing panels and any change in the electricity price. The 20-year result does include 0.5% ageing a year, upkeep of 1% of the cost each year, and a new inverter in year 10 at 12% of the cost.

## bill | Why your real bill will differ

RoofRay uses one flat rate for every kWh. Home bills in Bangladesh rise in steps: from June 2026 the first 75 units cost ৳5.26 each and units above 600 cost ৳17.35. Solar removes your most expensive units first. If you use a lot, the real saving can be larger than RoofRay shows, and if you use little it can be smaller. Demand charge and VAT are left out too.

> To get closer, put the average price from your own bill into [the price settings](/docs/your-prices).

## timing | When you use power matters

RoofRay compares a year of output with a year of use. In real life panels work in daylight, and an evening lamp still draws from the grid. Without net metering, count on using less of the output yourself.`,
    },
    bn: {
      title: 'বিল, সাশ্রয় ও খরচ ওঠার সময়',
      summary: 'সোলারে বিল কীভাবে বদলায়, আর RoofRay কীভাবে খরচ ওঠার বছর গোনে।',
      body: `
প্যানেল দুইভাবে টাকা বাঁচায়। যে বিদ্যুৎ নিজে ব্যবহার করেন, তা আর কিনতে হয় না। যা বাড়তি থাকে, চুক্তি থাকলে তা গ্রিডে দিয়ে মূল্য পাওয়া যায়।

## sum | RoofRay যে হিসাব করে

1. খরচ = নির্দিষ্ট ফি + প্রতি kW-এর দাম × সিস্টেমের আকার।
2. বার্ষিক সাশ্রয় = নিজে ব্যবহার করা kWh × বিদ্যুতের দাম + বাড়তি kWh × সেই দামের অর্ধেক।
3. খরচ ওঠার সময় = খরচ ÷ প্রথম বছরের সাশ্রয়।

নমুনা ছাদে {cost} ÷ বছরে প্রায় {savings}, অর্থাৎ প্রায় {payback} বছর।

## simple | একে সরল হিসাব বলা হয় কেন

এতে পরিষ্কার, মেরামত, প্যানেলের বয়স বা বিদ্যুতের দাম বদলানো ধরা হয় না। তবে ২০ বছরের ফলে বছরে 0.5% বয়সজনিত ক্ষতি, প্রতি বছর খরচের 1% রক্ষণাবেক্ষণ, আর দশম বছরে খরচের 12% দামে নতুন ইনভার্টার ধরা আছে।

## bill | আসল বিল কেন আলাদা হবে

RoofRay প্রতি kWh-এ একই দাম ধরে। বাংলাদেশে বাসার বিলে দাম ধাপে ধাপে বাড়ে: জুন ২০২৬ থেকে প্রথম 75 ইউনিট ৳5.26 করে, আর 600 ইউনিটের উপরে ৳17.35। সোলার আগে আপনার সবচেয়ে দামি ইউনিটগুলো কমায়। তাই বেশি ব্যবহার করলে আসল সাশ্রয় এখানকার চেয়ে বেশি হতে পারে, কম ব্যবহার করলে কম। ডিমান্ড চার্জ ও ভ্যাটও এখানে নেই।

> আরও কাছাকাছি হিসাব পেতে নিজের বিলের গড় দাম [দামের সেটিংয়ে](/docs/your-prices) বসান।

## timing | কখন বিদ্যুৎ ব্যবহার করেন, সেটাও জরুরি

RoofRay এক বছরের উৎপাদনের সঙ্গে এক বছরের ব্যবহার মেলায়। বাস্তবে প্যানেল কাজ করে দিনে, রাতের বাতি চলে গ্রিডের বিদ্যুতে। নেট মিটারিং না থাকলে ধরে নিন উৎপাদনের আরও কম অংশ নিজে ব্যবহার করবেন।`,
    },
  },
  {
    slug: 'net-metering',
    en: {
      title: 'Net metering',
      summary: 'What happens to power you do not use, and what RoofRay assumes about it.',
      body: `
With net metering, a meter counts the power you send to the grid as well as the power you take. What you send is set against what you take. It needs an application to your electricity company and its approval.

## assume | What RoofRay assumes

Surplus power is worth half the electricity price. That is a cautious placeholder, not the rule of any company. You can set it from 0% to 100% under **Change prices and rates** in Advanced mode. Use 0% if you will have no agreement.

## not | What RoofRay does not check

It does not check whether you qualify, the size limit for your connection, or the current terms. The rules were revised in 2025, and reports say home customers with single-phase and prepaid meters are now included. Read the current guideline at [SREDA](https://solar.sreda.gov.bd) and ask your electricity company before you count on the income.`,
    },
    bn: {
      title: 'নেট মিটারিং',
      summary: 'যে বিদ্যুৎ ব্যবহার করেন না তার কী হয়, আর RoofRay এ নিয়ে কী ধরে নেয়।',
      body: `
নেট মিটারিংয়ে মিটার গ্রিড থেকে নেওয়া বিদ্যুতের পাশাপাশি গ্রিডে দেওয়া বিদ্যুৎও গোনে। যা দেন তা, যা নেন তার সঙ্গে সমন্বয় হয়। এর জন্য আপনার বিদ্যুৎ কোম্পানিতে আবেদন ও অনুমোদন লাগে।

## assume | RoofRay যা ধরে নেয়

বাড়তি বিদ্যুতের মূল্য বিদ্যুতের দামের অর্ধেক। এটি সাবধানে ধরা একটি মান, কোনো কোম্পানির নিয়ম নয়। উন্নত মোডে **দাম ও হার বদলান** থেকে 0% থেকে 100% পর্যন্ত ঠিক করতে পারেন। চুক্তি না থাকলে 0% দিন।

## not | RoofRay যা যাচাই করে না

আপনি যোগ্য কি না, আপনার সংযোগে কত বড় সিস্টেম চলবে, বা এখনকার শর্ত কী, এসব যাচাই হয় না। ২০২৫ সালে নিয়ম বদলেছে, আর সংবাদ অনুযায়ী এখন সিঙ্গেল ফেজ ও প্রিপেইড মিটারের আবাসিক গ্রাহকেরাও এর আওতায়। এই আয়ের উপর ভরসা করার আগে [স্রেডার](https://solar.sreda.gov.bd) বর্তমান নির্দেশিকা পড়ুন এবং আপনার বিদ্যুৎ কোম্পানিকে জিজ্ঞেস করুন।`,
    },
  },
  {
    slug: 'load-shedding',
    en: {
      title: 'Load-shedding and batteries',
      summary: 'Whether the lights stay on when the grid goes off.',
      body: `
Usually they do not, unless the system has a battery or an inverter made to run without the grid. Most grid-connected systems switch off in a power cut, so that they do not send current into lines people are repairing.

## roofray | What RoofRay covers

RoofRay plans panels on a grid-connected building. It has no battery, generator or backup in its cost or its savings. Hours lost to load-shedding are not taken off the estimate either.

## ask | Ask your installer

- Will this system run when the grid is off?
- Which rooms or machines would it keep on, and for how long?
- What does the battery cost, and when will it need replacing?`,
    },
    bn: {
      title: 'লোডশেডিং ও ব্যাটারি',
      summary: 'গ্রিডের বিদ্যুৎ গেলে বাতি জ্বলবে কি না।',
      body: `
সাধারণত না, যদি না ব্যাটারি থাকে, অথবা গ্রিড ছাড়া চলতে পারে এমন ইনভার্টার থাকে। গ্রিডের সঙ্গে যুক্ত বেশির ভাগ সিস্টেম বিদ্যুৎ গেলে বন্ধ হয়ে যায়, যাতে মেরামত চলছে এমন লাইনে বিদ্যুৎ না যায়।

## roofray | RoofRay যা ধরে

RoofRay গ্রিডের সঙ্গে যুক্ত ভবনে প্যানেলের পরিকল্পনা করে। খরচ বা সাশ্রয়ে কোনো ব্যাটারি, জেনারেটর বা ব্যাকআপ ধরা নেই। লোডশেডিংয়ে নষ্ট হওয়া সময়ও হিসাব থেকে বাদ দেওয়া হয় না।

## ask | ইনস্টলারকে জিজ্ঞেস করুন

- গ্রিডে বিদ্যুৎ না থাকলে এই সিস্টেম চলবে?
- কোন ঘর বা যন্ত্র চালু থাকবে, আর কতক্ষণ?
- ব্যাটারির দাম কত, আর কবে বদলাতে হবে?`,
    },
  },
];
