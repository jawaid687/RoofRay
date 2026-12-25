/**
 * Text of the public pages in both languages. `[text](/path)` is a link, `**text**` is strong, and
 * {name} is a figure from the engine (figureText.ts). tests/site.test.ts keeps the two in step.
 */
import type { Language } from '../../i18n/translations';

interface Section { title: string; text: string }
interface PageText { title: string; description: string; lead: string }

export interface SiteCopy {
  nav: { label: string; skip: string; home: string; how: string; installers: string; accuracy: string; docs: string; about: string; privacy: string; open: string; menu: string; close: string; language: string; languageLabel: string };
  sun: { play: string; pause: string; label: string; season: string; december: string; june: string; lit: string };
  plan: { hint: string; blocked: string; spot: string };
  arches: { months: string[]; caption: string };
  home: {
    title: string; description: string; heading: string; lead: string; open: string; tour: string; sample: string; modelLabel: string; notes: { roof: string; tower: string };
    shade: { heading: string; text: string; december: string; june: string; planLabel: string; roofLabel: string; planCaption: string; roofCaption: string };
    spots: { heading: string; text: string; show: string; hide: string; label: string; low: string; high: string; blocked: string; rank: string; rankLabel: string };
    answer: { statement: string; terms: string };
    doors: { heading: string; owner: Section & { link: string }; installer: Section & { link: string } };
    limits: { heading: string; items: Section[]; link: string };
    close: { heading: string; text: string };
  };
  how: PageText & { steps: Section[]; planLabel: string; nowLabel: string; yearLabel: string; panelLabel: string; end: Section };
  installers: PageText & { control: { heading: string; items: Section[] }; handover: { heading: string; text: string; items: string[] }; report: { title: string; building: string; rows: [string, string][]; months: string; sign: string; caption: string }; rules: { heading: string; text: string; rows: [string, string][] }; end: Section };
  accuracy: PageText & { compare: { heading: string; text: string; head: string[]; rows: string[][]; note: string }; trust: { heading: string; items: Section[] }; missing: { heading: string; items: Section[] }; end: Section };
  about: PageText & { sections: Section[] };
  privacy: PageText & { sections: Section[] };
  docs: { title: string; description: string; lead: string; search: string; searchLabel: string; none: string; results: string; menu: string; onPage: string; previous: string; next: string; groups: string[]; start: string };
  missing: { title: string; text: string; home: string; docs: string };
  footer: { line: string; pages: string; learn: string; project: string; source: string; licence: string };
}

const en: SiteCopy = {
  nav: { label: 'Main', skip: 'Skip to the content', home: 'RoofRay home', how: 'How it works', installers: 'For installers', accuracy: 'Accuracy', docs: 'Docs', about: 'About', privacy: 'Privacy', open: 'Open the planner', menu: 'Menu', close: 'Close', language: 'বাংলা', languageLabel: 'Read this site in Bangla' },
  sun: { play: 'Play the day', pause: 'Pause the day', label: 'Time of day in Dhaka', season: 'Day of the year', december: '21 December', june: '21 June', lit: '{percent}% of the roof in sun' },
  plan: { hint: 'Point at a spot to see what it earns.', blocked: 'Equipment, or the space kept clear around it.', spot: 'This spot gets {share}% of the sun of the best spot.' },
  arches: { months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], caption: 'Estimated kWh each month. The line across marks the {use} kWh this building is assumed to use.' },
  home: {
    title: 'RoofRay: plan rooftop solar by where the sun lands',
    description: 'Move the sun over a 3D roof in Dhaka, see the shade, place solar panels and estimate the output, cost and payback. In English and Bangla.',
    heading: 'See where the sun lands before you buy a panel.',
    lead: 'RoofRay moves the sun over a 3D roof, finds the shade, places the panels and estimates what they make, cost and save.',
    open: 'Open the planner',
    tour: 'Take the guided tour',
    sample: 'Drag the sun to change the time of day.',
    notes: { roof: '{panels} panels here make about {annual} kWh a year.', tower: 'This tower stands 16 metres higher. Its shadow crosses the roof.' },
    modelLabel: 'A 3D model of the sample neighbourhood, in Dhaka. The middle roof carries solar panels and shows which parts are in sun at the chosen time.',
    shade: {
      heading: 'At noon in December, {decemberNoon}% of this roof is in the sun.',
      text: 'The tower to the south stands 16 metres higher, and the winter sun is low. In June the shadow falls short and {juneNoon}% of the roof is lit. Roof area alone would never tell you that.',
      december: 'Noon, 21 December',
      june: 'Noon, 21 June',
      planLabel: 'The eight larger sample buildings from above, with their shadows at the chosen time',
      roofLabel: 'The sample roof from above. Yellow cells are in sun, dark cells are in shade.',
      planCaption: 'The eight larger buildings and their heights. North is up.',
      roofCaption: 'The marked roof, checked at {cells} points.',
    },
    spots: {
      heading: 'Over a year, the worst spot gets {lowest}% of the sun of the best.',
      text: 'RoofRay repeats the check through the day for every month, adds the light that comes from the open sky, and corrects for local weather. Panels go to the best spots first.',
      show: 'Place the panels',
      hide: 'Remove the panels',
      label: 'The sample roof coloured by yearly sun, from red for the least to green for the most',
      low: 'Least sun',
      high: 'Most sun',
      blocked: 'Blocked',
      rank: 'Every open spot on the roof, from least to most sun. The dark ones are under panels.',
      rankLabel: 'Bars for every open spot on the sample roof, from least to most yearly sun. The spots under panels are mostly the sunny ones.',
    },
    answer: {
      statement: 'On the example roof, **{panels} panels** make about **{annual} kWh** a year. They cost about **{cost}** and pay for themselves in about **{payback} years**.',
      terms: 'A sample building in Dhaka that uses {use} kWh a month, with {watt} W panels, a flat price of {tariff} per kWh and an assumed installation cost. An estimate, not a quotation. [See every assumption](/docs/assumptions).',
    },
    doors: {
      heading: 'Two ways in',
      owner: { title: 'You own the roof', text: 'Choose a building, say how much electricity you use, and get an answer in plain words.', link: 'See how it works' },
      installer: { title: 'You fit the panels', text: 'Place each panel yourself, use your own prices, and print a one-page report for the customer.', link: 'See the installer tools' },
    },
    limits: {
      heading: 'What it cannot tell you yet',
      items: [
        { title: 'Your own address', text: 'RoofRay works on 30 sample buildings. You cannot load your own roof yet.' },
        { title: 'Your exact bill', text: 'It uses one flat price per kWh. Real home bills rise in steps.' },
        { title: 'If the roof can carry it', text: 'Structure, wiring and approval need an engineer on site.' },
      ],
      link: 'Read what is checked and what is assumed',
    },
    close: { heading: 'The sun is already on the roof.', text: 'Pick a sample building and see what it could do. No account needed.' },
  },
  how: {
    title: 'How RoofRay works',
    description: 'Five steps from a roof to an answer: the building, the sun, the best spots, the panels and the money.',
    lead: 'Five steps take you from a roof to an answer. The drawings on this page come from the same calculations as the planner.',
    steps: [
      { title: 'Choose a building', text: 'Pick a city and one of 30 sample buildings, from a small house to a tower. RoofRay knows the shape of each roof, the equipment on it, and the buildings and trees around it, because all of them throw shade.' },
      { title: 'Follow the sun', text: 'For any day and time, RoofRay works out where the sun stands. From each point of the roof it draws a line to the sun. If a building or a water tank is in the way, that point is in shade.' },
      { title: 'Add up a year', text: 'It checks one day in every month, each half hour from sunrise to sunset, and adds the light from the open sky. Long-term NASA weather records for the city then bring the figure down to earth.' },
      { title: 'Place the panels', text: 'Tell it your monthly use and your goal. RoofRay keeps 0.8 m clear at the edges and 0.5 m around equipment, then fills the sunniest spots until your goal is met.' },
      { title: 'Read the answer', text: 'You see the electricity made each month, the share of your use it covers, the cost, the saving and the payback time. An optional AI advisor can explain the result. It does not calculate it.' },
    ],
    planLabel: 'The sample buildings from above with their shadows',
    nowLabel: 'The sample roof with sunlit and shaded cells',
    yearLabel: 'The sample roof coloured by yearly sun',
    panelLabel: 'The sample roof with {panels} panels on its sunniest spots',
    end: { title: 'Try it on a sample roof', text: 'The guided tour walks you through the same five steps in the planner.' },
  },
  installers: {
    title: 'RoofRay for installers',
    description: 'Place panels by hand, use your own prices and print a one-page first estimate for a customer.',
    lead: 'Talk a customer through shade, layout and cost before anyone climbs a ladder. Today that means a sample building that resembles theirs.',
    control: {
      heading: 'Change anything the automatic layout did',
      items: [
        { title: 'Place, turn and move panels', text: 'Advanced mode has a Manual Studio. Click to place a panel, drag to move it, press Q or E to turn it. Fifty steps of undo.' },
        { title: 'Fill an area', text: 'Drag over part of the roof and RoofRay fills it with panels that respect the edges and the equipment.' },
        { title: 'Ask for the best spot', text: 'Show the sunniest free places, or add one panel at the best of them.' },
        { title: 'Use your own prices', text: 'Set the electricity price, cost per kW, fixed fee, credit for exported power and grid emission factor, in taka or dollars.' },
      ],
    },
    handover: {
      heading: 'Hand over one page',
      text: 'The report prints on a single A4 sheet or saves as a PDF from the browser, in English or Bangla.',
      items: ['Monthly bill now and with solar', 'Cost, upkeep and payback', '20-year result', 'Roof plan drawn to scale', 'Electricity made each month', 'Space for your details and signature'],
    },
    report: {
      title: 'Solar estimate',
      building: 'Sample building, Dhaka',
      rows: [['Panels', '{panels}, {kw} kW'], ['Made in a year', '{annual} kWh'], ['Saved in a year', '{savings}'], ['Cost', '{cost}'], ['Pays for itself in', '{payback} years']],
      months: 'kWh each month',
      sign: 'Signature',
      caption: 'An example, drawn from the sample roof’s figures. The printed report has more detail.',
    },
    rules: {
      heading: 'The rules every layout follows',
      text: 'These are RoofRay’s own settings, not a statement about any code or regulation.',
      rows: [['Clear strip at the roof edge', '0.8 m'], ['Clear space around equipment', '0.5 m'], ['Panel', '400 W, 1.13 × 1.72 m'], ['Tilt and direction', 'Flat roof: 10°, facing south in Bangladesh. Sloped roof: as the slope'], ['Losses in cables, inverter, dust and ageing', '14%']],
    },
    end: { title: 'Open it in Advanced mode', text: 'Manual Studio and the price settings are ready as soon as you choose a building.' },
  },
  accuracy: {
    title: 'What is checked, what is assumed',
    description: 'How RoofRay’s yearly estimates compare with PVGIS, and what the model leaves out.',
    lead: 'A solar estimate is only useful if you know how far to trust it. This page says what has been compared, what is assumed, and what is missing.',
    compare: {
      heading: 'Compared with another model',
      text: 'PVGIS is the European Commission’s solar calculator. For the same unshaded 1 kW system tilted 10°, the yearly estimates are within 3% in three cities.',
      head: ['City', 'RoofRay', 'PVGIS', 'Difference'],
      rows: [['Dhaka', '1,315', '1,325', '−0.8%'], ['Phoenix', '1,726', '1,708', '+1.1%'], ['London', '945', '920', '+2.7%']],
      note: 'kWh a year for each kW of panels. This compares one model with another. RoofRay has not been compared with a metered solar system.',
    },
    trust: {
      heading: 'What stands behind the figures',
      items: [
        { title: 'The position of the sun', text: 'Published NOAA equations, for the place, date and time you choose.' },
        { title: 'The weather', text: 'Long-term monthly averages from NASA POWER. If they cannot be loaded, RoofRay uses clear skies, says so, and the estimate is too high.' },
        { title: 'The arithmetic', text: 'Ordinary program code, covered by automated tests. The same inputs always give the same figures, and no language model works them out.' },
      ],
    },
    missing: {
      heading: 'What is left out',
      items: [
        { title: 'Shade inside the electronics', text: 'A shadow on part of a panel can cut its output by more than the shaded area. RoofRay counts the lost light only.' },
        { title: 'Real trees and wires', text: 'The sample trees count as solid shapes. Real trees grow and let some light through. Wires and signs are not in the model.' },
        { title: 'Monthly precision', text: 'Yearly totals agree well with PVGIS. Single months can differ by much more, up to about 19% in Dhaka.' },
        { title: 'Current prices', text: 'The electricity price and installation cost are starting assumptions. Replace them with a real quote.' },
        { title: 'Permission and safety', text: 'RoofRay does not check net metering rules, roof strength, wiring or fire access.' },
      ],
    },
    end: { title: 'Read the full method', text: 'Each formula and constant is in the documentation: [the method](/docs/method), [the assumptions](/docs/assumptions) and [the limits](/docs/limits).' },
  },
  about: {
    title: 'About RoofRay',
    description: 'A working prototype for planning rooftop solar in Bangladesh, open source and in two languages.',
    lead: 'RoofRay is a working prototype that gives building owners and installers in Bangladesh a first estimate before anyone pays for a full site survey.',
    sections: [
      { title: 'Why it exists', text: 'In a dense city, the building next door decides how much a roof can earn. That is hard to see from the street and easy to leave out of a quotation. RoofRay makes the shade visible first and does the sums second.' },
      { title: 'Why two languages', text: 'A decision about your own roof should be possible in your own language. Every page, message and report is in English and Bangla.' },
      { title: 'Where the AI is, and is not', text: 'An optional advisor, using Google Gemini, answers questions about a finished plan and lists the sources it was given. The solar and money figures come from RoofRay’s own calculations.' },
      { title: 'What these pages are modelled on', text: 'The concrete, marble bands, brick and great cut openings refer to the National Assembly building in Dhaka by Louis Kahn, where daylight is part of the structure.' },
      { title: 'Who can use it', text: 'RoofRay is being prepared for the International AI Builders Congress 2026. The code is open under the MIT licence. [Read it on GitHub](https://github.com/jawaid687/RoofRay).' },
    ],
  },
  privacy: {
    title: 'What happens to your data',
    description: 'What RoofRay keeps in your browser, what it sends, and how to delete it.',
    lead: 'There are no accounts. Your plan stays in your browser unless you ask the AI advisor a question.',
    sections: [
      { title: 'Kept in your browser', text: 'Your current plan, up to five earlier versions, your language and display choices, whether you have seen the guide, and weather data for seven days.' },
      { title: 'Sent to NASA', text: 'To load weather, your browser asks NASA POWER for the coordinates of the chosen city, rounded to two decimals. NASA sees the request as it would any visit.' },
      { title: 'Sent when you ask the advisor', text: 'Your question, the last six messages and the details of your plan go to the RoofRay server and on to Google Gemini. Do not type personal details. If you never ask, nothing is sent.' },
      { title: 'Other requests', text: 'The fonts come from Google Fonts. The site is hosted on Cloudflare, which keeps technical logs. To limit misuse, the server holds IP addresses in memory for a short time.' },
      { title: 'Not here', text: 'RoofRay has no analytics or advertising code.' },
      { title: 'Delete it', text: 'Clear this site’s data in your browser settings. That removes the plan and its earlier versions for good.' },
    ],
  },
  docs: {
    title: 'Documentation', description: 'Guides to planning rooftop solar with RoofRay, and the full method behind its figures.',
    lead: 'Start with your first plan, or go straight to the question you have.',
    search: 'Search the docs', searchLabel: 'Search the documentation', none: 'Nothing found for “{query}”. Try a shorter word.', results: 'Search results',
    menu: 'All articles', onPage: 'On this page', previous: 'Previous', next: 'Next',
    groups: ['Start', 'Understand your roof', 'Do a task', 'Check the figures', 'Look things up'], start: 'Begin with your first plan',
  },
  missing: { title: 'There is no page here', text: 'The address may be old or mistyped.', home: 'Go to the home page', docs: 'Search the docs' },
  footer: { line: 'Estimates for planning, made on sample buildings. A real installation needs a site survey.', pages: 'RoofRay', learn: 'Learn', project: 'Project', source: 'Source code', licence: 'MIT licence, 2026' },
};

const bn: SiteCopy = {
  nav: { label: 'প্রধান', skip: 'মূল লেখায় যান', home: 'RoofRay-এর প্রথম পাতা', how: 'যেভাবে কাজ করে', installers: 'ইনস্টলারদের জন্য', accuracy: 'নির্ভুলতা', docs: 'সহায়িকা', about: 'পরিচিতি', privacy: 'গোপনীয়তা', open: 'প্ল্যানার খুলুন', menu: 'মেনু', close: 'বন্ধ করুন', language: 'English', languageLabel: 'এই সাইট ইংরেজিতে পড়ুন' },
  sun: { play: 'দিন চালু করুন', pause: 'দিন থামান', label: 'ঢাকায় দিনের সময়', season: 'বছরের দিন', december: '২১ ডিসেম্বর', june: '২১ জুন', lit: 'ছাদের {percent}% অংশে রোদ' },
  plan: { hint: 'কোন জায়গায় কত রোদ, দেখতে সেখানে নির্দেশ করুন।', blocked: 'যন্ত্রপাতি, অথবা তার চারপাশে খালি রাখা জায়গা।', spot: 'সেরা জায়গার তুলনায় এখানে {share}% রোদ পড়ে।' },
  arches: { months: ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে'], caption: 'প্রতি মাসে আনুমানিক কত kWh। আড়াআড়ি দাগটি এই ভবনের ধরে নেওয়া মাসিক ব্যবহার, {use} kWh।' },
  home: {
    title: 'RoofRay: রোদ দেখে ছাদে সোলারের পরিকল্পনা',
    description: 'ঢাকার একটি ৩ডি ছাদের উপর সূর্য সরান, ছায়া দেখুন, সোলার প্যানেল বসান এবং উৎপাদন, খরচ ও খরচ ওঠার সময় হিসাব করুন। বাংলা ও ইংরেজিতে।',
    heading: 'প্যানেল কেনার আগে দেখুন রোদ কোথায় পড়ে।',
    lead: 'RoofRay একটি ৩ডি ছাদের উপর সূর্য ঘোরায়, ছায়া খুঁজে বের করে, প্যানেল বসায়, আর হিসাব করে কত বিদ্যুৎ হবে, কত খরচ, কত সাশ্রয়।',
    open: 'প্ল্যানার খুলুন',
    tour: 'গাইড দেখে শুরু করুন',
    sample: 'সূর্য টেনে দিনের সময় বদলান।',
    notes: { roof: 'এখানে {panels}টি প্যানেল থেকে বছরে প্রায় {annual} kWh বিদ্যুৎ।', tower: 'এই ভবনটি ১৬ মিটার বেশি উঁচু। এর ছায়া ছাদের উপর দিয়ে যায়।' },
    modelLabel: 'ঢাকায় নমুনা পাড়ার ৩ডি মডেল। মাঝের ছাদে সোলার প্যানেল আছে, আর বাছাই করা সময়ে কোন অংশে রোদ তা দেখা যায়।',
    shade: {
      heading: 'ডিসেম্বরের দুপুর ১২টায় এই ছাদের {decemberNoon}% অংশে রোদ থাকে।',
      text: 'দক্ষিণের উঁচু ভবনটি ১৬ মিটার বেশি উঁচু, আর শীতের সূর্য থাকে নিচুতে। জুনে সেই ছায়া ছাদ পর্যন্ত পৌঁছায় না, তখন ছাদের {juneNoon}% অংশে রোদ। শুধু ছাদের মাপ দেখে এটা বোঝা যায় না।',
      december: 'দুপুর ১২টা, ২১ ডিসেম্বর',
      june: 'দুপুর ১২টা, ২১ জুন',
      planLabel: 'উপর থেকে আটটি বড় নমুনা ভবন ও বাছাই করা সময়ে তাদের ছায়া',
      roofLabel: 'উপর থেকে নমুনা ছাদ। হলুদ ঘরে রোদ, গাঢ় ঘরে ছায়া।',
      planCaption: 'আটটি বড় ভবন ও তাদের উচ্চতা। উপরের দিক উত্তর।',
      roofCaption: 'চিহ্নিত ছাদটি, {cells}টি বিন্দুতে পরীক্ষা করা।',
    },
    spots: {
      heading: 'সারা বছরে সবচেয়ে খারাপ জায়গাটি পায় সেরা জায়গার {lowest}% রোদ।',
      text: 'RoofRay প্রতি মাসে সারা দিন ধরে এই পরীক্ষা চালায়, খোলা আকাশ থেকে আসা আলো যোগ করে, আর স্থানীয় আবহাওয়া অনুযায়ী হিসাব ঠিক করে। প্যানেল বসে সবচেয়ে ভালো জায়গা থেকে।',
      show: 'প্যানেল বসান',
      hide: 'প্যানেল সরান',
      label: 'সারা বছরের রোদ অনুযায়ী রঙ করা নমুনা ছাদ, লাল মানে সবচেয়ে কম আর সবুজ মানে সবচেয়ে বেশি',
      low: 'সবচেয়ে কম রোদ',
      high: 'সবচেয়ে বেশি রোদ',
      blocked: 'বসানো যাবে না',
      rank: 'ছাদের প্রতিটি খোলা জায়গা, সবচেয়ে কম থেকে সবচেয়ে বেশি রোদ। গাঢ় দাগগুলোর উপর প্যানেল আছে।',
      rankLabel: 'নমুনা ছাদের প্রতিটি খোলা জায়গার দাগ, বছরে সবচেয়ে কম থেকে সবচেয়ে বেশি রোদ। প্যানেলের নিচের জায়গাগুলোর বেশির ভাগেই রোদ বেশি।',
    },
    answer: {
      statement: 'নমুনা ছাদে **{panels}টি প্যানেল** থেকে বছরে প্রায় **{annual} kWh** বিদ্যুৎ। খরচ প্রায় **{cost}**, আর তা উঠে আসে প্রায় **{payback} বছরে**।',
      terms: 'ঢাকার একটি নমুনা ভবন, মাসে {use} kWh ব্যবহার, {watt} ওয়াটের প্যানেল, প্রতি kWh-এ একই দাম {tariff} এবং ধরে নেওয়া স্থাপন খরচ। এটি আনুমানিক হিসাব, দরপত্র নয়। [সব অনুমান দেখুন](/docs/assumptions)।',
    },
    doors: {
      heading: 'শুরু করার দুটি পথ',
      owner: { title: 'ছাদটি আপনার', text: 'একটি ভবন বাছুন, মাসে কত বিদ্যুৎ লাগে লিখুন, আর সহজ ভাষায় উত্তর নিন।', link: 'কীভাবে কাজ করে দেখুন' },
      installer: { title: 'প্যানেল বসান আপনি', text: 'নিজের হাতে প্রতিটি প্যানেল বসান, নিজের দাম দিন, আর গ্রাহকের জন্য এক পাতার রিপোর্ট ছাপান।', link: 'ইনস্টলারের সুবিধা দেখুন' },
    },
    limits: {
      heading: 'এখনও যা বলতে পারে না',
      items: [
        { title: 'আপনার নিজের ঠিকানা', text: 'RoofRay এখন ৩০টি নমুনা ভবনে কাজ করে। নিজের ছাদ এখনও যোগ করা যায় না।' },
        { title: 'আপনার হুবহু বিল', text: 'এখানে প্রতি kWh-এ একই দাম ধরা হয়। বাসার আসল বিলে দাম ধাপে ধাপে বাড়ে।' },
        { title: 'ছাদ ভার নিতে পারবে কি না', text: 'কাঠামো, ওয়্যারিং ও অনুমোদনের জন্য প্রকৌশলীকে সরাসরি দেখতে হবে।' },
      ],
      link: 'কী যাচাই করা আর কী ধরে নেওয়া, পড়ুন',
    },
    close: { heading: 'রোদ তো ছাদে পড়ছেই।', text: 'একটি নমুনা ভবন বেছে দেখুন কতটা সম্ভব। অ্যাকাউন্ট লাগে না।' },
  },
  how: {
    title: 'RoofRay যেভাবে কাজ করে',
    description: 'ছাদ থেকে উত্তর পর্যন্ত পাঁচটি ধাপ: ভবন, সূর্য, সেরা জায়গা, প্যানেল ও টাকার হিসাব।',
    lead: 'ছাদ থেকে উত্তর পর্যন্ত পাঁচটি ধাপ। এই পাতার আঁকাগুলো প্ল্যানারের একই হিসাব থেকে নেওয়া।',
    steps: [
      { title: 'একটি ভবন বাছুন', text: 'একটি শহর আর ৩০টি নমুনা ভবনের একটি বেছে নিন, ছোট বাড়ি থেকে উঁচু ভবন পর্যন্ত। প্রতিটি ছাদের আকার, তার উপরের যন্ত্রপাতি আর আশপাশের ভবন ও গাছ RoofRay-এর জানা, কারণ এগুলো সবই ছায়া ফেলে।' },
      { title: 'সূর্যের পথ ধরুন', text: 'যেকোনো দিন ও সময়ে সূর্য কোথায়, RoofRay তা বের করে। তারপর ছাদের প্রতিটি বিন্দু থেকে সূর্যের দিকে একটি রেখা টানে। পথে কোনো ভবন বা পানির ট্যাংক পড়লে সেই বিন্দুতে ছায়া।' },
      { title: 'পুরো বছর যোগ করুন', text: 'প্রতি মাসের একটি দিনে সূর্যোদয় থেকে সূর্যাস্ত পর্যন্ত আধা ঘণ্টা পরপর পরীক্ষা হয়, সঙ্গে যোগ হয় খোলা আকাশের আলো। তারপর ওই শহরের জন্য নাসার দীর্ঘমেয়াদি আবহাওয়ার তথ্য দিয়ে হিসাব বাস্তবের কাছে আনা হয়।' },
      { title: 'প্যানেল বসান', text: 'মাসিক ব্যবহার আর লক্ষ্য জানান। RoofRay কিনারায় ০.৮ মিটার ও যন্ত্রপাতির চারপাশে ০.৫ মিটার খালি রাখে, তারপর লক্ষ্য পূরণ হওয়া পর্যন্ত সবচেয়ে রোদেলা জায়গাগুলো ভরে।' },
      { title: 'উত্তর পড়ুন', text: 'মাসে মাসে কত বিদ্যুৎ, আপনার চাহিদার কতটা মেটে, খরচ, সাশ্রয় আর খরচ উঠতে কত বছর, সব দেখা যায়। চাইলে এআই উপদেষ্টা ফলাফল বুঝিয়ে দেয়। হিসাব সে করে না।' },
    ],
    planLabel: 'উপর থেকে নমুনা ভবন ও তাদের ছায়া',
    nowLabel: 'রোদ ও ছায়ার ঘরসহ নমুনা ছাদ',
    yearLabel: 'সারা বছরের রোদ অনুযায়ী রঙ করা নমুনা ছাদ',
    panelLabel: 'সবচেয়ে রোদেলা জায়গায় {panels}টি প্যানেলসহ নমুনা ছাদ',
    end: { title: 'একটি নমুনা ছাদে চেষ্টা করুন', text: 'গাইডটি প্ল্যানারে এই পাঁচটি ধাপ একে একে দেখিয়ে দেয়।' },
  },
  installers: {
    title: 'ইনস্টলারদের জন্য RoofRay',
    description: 'নিজের হাতে প্যানেল বসান, নিজের দাম দিন, আর গ্রাহকের জন্য এক পাতার প্রাথমিক হিসাব ছাপান।',
    lead: 'কেউ ছাদে ওঠার আগেই গ্রাহককে ছায়া, বিন্যাস ও খরচ বুঝিয়ে বলুন। আপাতত তাঁর ভবনের মতো একটি নমুনা ভবন দিয়ে।',
    control: {
      heading: 'স্বয়ংক্রিয় বিন্যাসের যেকোনো কিছু বদলান',
      items: [
        { title: 'প্যানেল বসান, ঘোরান, সরান', text: 'উন্নত মোডে আছে ম্যানুয়াল স্টুডিও। ক্লিক করে বসান, টেনে সরান, Q বা E চেপে ঘোরান। পঞ্চাশ ধাপ পর্যন্ত পূর্বাবস্থায় ফেরা যায়।' },
        { title: 'একটি অংশ ভরে ফেলুন', text: 'ছাদের একটি অংশের উপর টেনে নিন। কিনারা ও যন্ত্রপাতির জায়গা বাদ রেখে RoofRay সেখানে প্যানেল বসাবে।' },
        { title: 'সেরা জায়গা জেনে নিন', text: 'সবচেয়ে রোদেলা খালি জায়গাগুলো দেখুন, অথবা সেরাটিতে একটি প্যানেল যোগ করুন।' },
        { title: 'নিজের দাম ব্যবহার করুন', text: 'বিদ্যুতের দাম, প্রতি kW খরচ, নির্দিষ্ট ফি, গ্রিডে দেওয়া বিদ্যুতের মূল্য ও গ্রিডের নিঃসরণ হার টাকা বা ডলারে ঠিক করুন।' },
      ],
    },
    handover: {
      heading: 'হাতে দিন এক পাতা',
      text: 'রিপোর্টটি একটি A4 পাতায় ছাপা যায়, অথবা ব্রাউজার থেকে PDF হিসেবে রাখা যায়, বাংলা বা ইংরেজিতে।',
      items: ['এখনকার ও সোলারসহ মাসিক বিল', 'খরচ, রক্ষণাবেক্ষণ ও খরচ ওঠার সময়', '২০ বছরের ফল', 'মাপ অনুযায়ী আঁকা ছাদের নকশা', 'প্রতি মাসের বিদ্যুৎ উৎপাদন', 'আপনার তথ্য ও স্বাক্ষরের জায়গা'],
    },
    report: {
      title: 'সোলার হিসাব',
      building: 'নমুনা ভবন, ঢাকা',
      rows: [['প্যানেল', '{panels}টি, {kw} kW'], ['বছরে বিদ্যুৎ', '{annual} kWh'], ['বছরে সাশ্রয়', '{savings}'], ['খরচ', '{cost}'], ['খরচ উঠবে', '{payback} বছরে']],
      months: 'প্রতি মাসের kWh',
      sign: 'স্বাক্ষর',
      caption: 'এটি নমুনা ছাদের হিসাব দিয়ে আঁকা একটি উদাহরণ। ছাপা রিপোর্টে আরও তথ্য থাকে।',
    },
    rules: {
      heading: 'প্রতিটি বিন্যাস যে নিয়ম মানে',
      text: 'এগুলো RoofRay-এর নিজস্ব সেটিং, কোনো বিধিমালার বক্তব্য নয়।',
      rows: [['ছাদের কিনারায় খালি জায়গা', '0.8 মিটার'], ['যন্ত্রপাতির চারপাশে খালি জায়গা', '0.5 মিটার'], ['প্যানেল', '400 ওয়াট, 1.13 × 1.72 মিটার'], ['ঢাল ও দিক', 'সমতল ছাদে 10°, বাংলাদেশে দক্ষিণমুখী। ঢালু ছাদে ঢাল বরাবর'], ['তার, ইনভার্টার, ধুলা ও বয়সজনিত ক্ষতি', '14%']],
    },
    end: { title: 'উন্নত মোডে খুলুন', text: 'একটি ভবন বাছলেই ম্যানুয়াল স্টুডিও ও দামের সেটিং ব্যবহার করা যায়।' },
  },
  accuracy: {
    title: 'কী যাচাই করা, কী ধরে নেওয়া',
    description: 'RoofRay-এর বার্ষিক হিসাব PVGIS-এর সঙ্গে কতটা মেলে, আর মডেলে কী বাদ আছে।',
    lead: 'কতটা ভরসা করা যায় তা জানলেই সোলারের হিসাব কাজে লাগে। কী মিলিয়ে দেখা হয়েছে, কী ধরে নেওয়া, আর কী বাদ আছে, এই পাতায় তা বলা আছে।',
    compare: {
      heading: 'আরেকটি মডেলের সঙ্গে তুলনা',
      text: 'PVGIS হলো ইউরোপীয় কমিশনের সোলার ক্যালকুলেটর। ছায়াহীন, ১০° ঢালের একই ১ kW সিস্টেমে তিনটি শহরে বার্ষিক হিসাবের পার্থক্য ৩%-এর মধ্যে।',
      head: ['শহর', 'RoofRay', 'PVGIS', 'পার্থক্য'],
      rows: [['ঢাকা', '1,315', '1,325', '−0.8%'], ['ফিনিক্স', '1,726', '1,708', '+1.1%'], ['লন্ডন', '945', '920', '+2.7%']],
      note: 'প্রতি kW প্যানেলে বছরে কত kWh। এটি এক মডেলের সঙ্গে আরেক মডেলের তুলনা। মিটার বসানো কোনো আসল সোলার সিস্টেমের সঙ্গে RoofRay মিলিয়ে দেখা হয়নি।',
    },
    trust: {
      heading: 'হিসাবের পেছনে যা আছে',
      items: [
        { title: 'সূর্যের অবস্থান', text: 'আপনার বাছাই করা জায়গা, দিন ও সময়ের জন্য NOAA-এর প্রকাশিত সমীকরণ।' },
        { title: 'আবহাওয়া', text: 'NASA POWER-এর দীর্ঘমেয়াদি মাসিক গড়। তা না পাওয়া গেলে RoofRay মেঘহীন আকাশ ধরে নেয়, সে কথা জানায়, আর হিসাব তখন বেশি আসে।' },
        { title: 'অঙ্ক', text: 'সাধারণ প্রোগ্রাম কোড, স্বয়ংক্রিয় পরীক্ষা দিয়ে যাচাই করা। একই তথ্যে সবসময় একই ফল, কোনো ভাষা মডেল এগুলো হিসাব করে না।' },
      ],
    },
    missing: {
      heading: 'যা বাদ আছে',
      items: [
        { title: 'প্যানেলের ভেতরে ছায়ার প্রভাব', text: 'প্যানেলের এক অংশে ছায়া পড়লে উৎপাদন ছায়ার অনুপাতের চেয়ে বেশি কমতে পারে। RoofRay শুধু হারানো আলোটুকু ধরে।' },
        { title: 'আসল গাছ ও তার', text: 'নমুনা গাছগুলোকে নিরেট আকার ধরে ছায়া হিসাব হয়। আসল গাছ বাড়ে, আর কিছু আলো পাতার ফাঁক দিয়ে আসে। তার ও সাইনবোর্ড মডেলে নেই।' },
        { title: 'মাসভিত্তিক নির্ভুলতা', text: 'বার্ষিক মোট PVGIS-এর কাছাকাছি। কিন্তু আলাদা মাসে পার্থক্য অনেক বেশি হতে পারে, ঢাকায় প্রায় ১৯% পর্যন্ত।' },
        { title: 'বর্তমান দাম', text: 'বিদ্যুতের দাম ও স্থাপন খরচ শুরুর অনুমান মাত্র। আসল দর পেলে বদলে নিন।' },
        { title: 'অনুমতি ও নিরাপত্তা', text: 'নেট মিটারিংয়ের নিয়ম, ছাদের শক্তি, ওয়্যারিং বা আগুনের সময় চলাচলের পথ RoofRay যাচাই করে না।' },
      ],
    },
    end: { title: 'পুরো পদ্ধতি পড়ুন', text: 'প্রতিটি সূত্র ও ধ্রুবক সহায়িকায় আছে: [পদ্ধতি](/docs/method), [অনুমান](/docs/assumptions) ও [সীমাবদ্ধতা](/docs/limits)।' },
  },
  about: {
    title: 'RoofRay পরিচিতি',
    description: 'বাংলাদেশে ছাদে সোলার পরিকল্পনার একটি চালু প্রোটোটাইপ, উন্মুক্ত কোড, দুই ভাষায়।',
    lead: 'RoofRay একটি চালু প্রোটোটাইপ। পুরো সাইট জরিপে টাকা খরচের আগে বাংলাদেশের ভবন মালিক ও ইনস্টলারদের একটি প্রাথমিক হিসাব দেয়।',
    sections: [
      { title: 'কেন তৈরি', text: 'ঘন শহরে একটি ছাদ কত আয় করবে, তা অনেকটা ঠিক করে পাশের ভবন। রাস্তা থেকে সেটা বোঝা কঠিন, আর দরপত্র থেকে বাদ পড়া সহজ। RoofRay আগে ছায়া দেখায়, তারপর হিসাব করে।' },
      { title: 'কেন দুই ভাষায়', text: 'নিজের ছাদের সিদ্ধান্ত নিজের ভাষায় নিতে পারা উচিত। প্রতিটি পাতা, বার্তা ও রিপোর্ট বাংলা ও ইংরেজিতে আছে।' },
      { title: 'এআই কোথায় আছে, কোথায় নেই', text: 'গুগল জেমিনি-ভিত্তিক একটি ঐচ্ছিক উপদেষ্টা তৈরি পরিকল্পনা নিয়ে প্রশ্নের উত্তর দেয় এবং তাকে দেওয়া উৎসগুলো দেখায়। সোলার ও টাকার হিসাব আসে RoofRay-এর নিজের গণনা থেকে।' },
      { title: 'এই পাতাগুলোর নকশা যেখান থেকে', text: 'কংক্রিট, মার্বেলের দাগ, ইট আর বড় বড় কাটা ফাঁক ঢাকায় লুই কানের জাতীয় সংসদ ভবনের কথা মনে রেখে করা, যেখানে দিনের আলো ভবনেরই অংশ।' },
      { title: 'কারা ব্যবহার করতে পারেন', text: 'RoofRay তৈরি হচ্ছে International AI Builders Congress 2026-এর জন্য। কোড MIT লাইসেন্সে উন্মুক্ত। [গিটহাবে দেখুন](https://github.com/jawaid687/RoofRay)।' },
    ],
  },
  privacy: {
    title: 'আপনার তথ্যের কী হয়',
    description: 'RoofRay আপনার ব্রাউজারে কী রাখে, কী পাঠায়, আর কীভাবে তা মুছবেন।',
    lead: 'কোনো অ্যাকাউন্ট নেই। এআই উপদেষ্টাকে প্রশ্ন না করলে আপনার পরিকল্পনা আপনার ব্রাউজারেই থাকে।',
    sections: [
      { title: 'আপনার ব্রাউজারে থাকে', text: 'এখনকার পরিকল্পনা, আগের সর্বোচ্চ পাঁচটি সংস্করণ, ভাষা ও দেখার পছন্দ, গাইড দেখেছেন কি না, আর সাত দিনের জন্য আবহাওয়ার তথ্য।' },
      { title: 'নাসার কাছে যায়', text: 'আবহাওয়ার তথ্য আনতে আপনার ব্রাউজার NASA POWER-কে বাছাই করা শহরের স্থানাঙ্ক পাঠায়, দুই দশমিক পর্যন্ত। যেকোনো ওয়েবসাইট দেখার মতোই নাসা এই অনুরোধ দেখতে পায়।' },
      { title: 'উপদেষ্টাকে প্রশ্ন করলে যায়', text: 'আপনার প্রশ্ন, শেষ ছয়টি বার্তা ও পরিকল্পনার বিবরণ RoofRay সার্ভার হয়ে গুগল জেমিনিতে যায়। ব্যক্তিগত তথ্য লিখবেন না। প্রশ্ন না করলে কিছুই পাঠানো হয় না।' },
      { title: 'অন্যান্য অনুরোধ', text: 'ফন্ট আসে Google Fonts থেকে। সাইটটি চলে Cloudflare-এ, যারা কারিগরি লগ রাখে। অপব্যবহার ঠেকাতে সার্ভার অল্প সময় আইপি ঠিকানা মেমোরিতে রাখে।' },
      { title: 'যা নেই', text: 'RoofRay-এ কোনো অ্যানালিটিক্স বা বিজ্ঞাপনের কোড নেই।' },
      { title: 'মুছে ফেলুন', text: 'ব্রাউজারের সেটিং থেকে এই সাইটের তথ্য মুছে দিন। পরিকল্পনা ও আগের সব সংস্করণ চিরতরে মুছে যাবে।' },
    ],
  },
  docs: {
    title: 'সহায়িকা', description: 'RoofRay দিয়ে ছাদে সোলার পরিকল্পনার নির্দেশনা, আর হিসাবের পুরো পদ্ধতি।',
    lead: 'প্রথম পরিকল্পনা দিয়ে শুরু করুন, অথবা সরাসরি আপনার প্রশ্নে যান।',
    search: 'সহায়িকায় খুঁজুন', searchLabel: 'সহায়িকায় খুঁজুন', none: '“{query}” দিয়ে কিছু পাওয়া যায়নি। ছোট শব্দ দিয়ে চেষ্টা করুন।', results: 'খোঁজার ফল',
    menu: 'সব লেখা', onPage: 'এই পাতায়', previous: 'আগেরটি', next: 'পরেরটি',
    groups: ['শুরু', 'আপনার ছাদ বুঝুন', 'কাজ করুন', 'হিসাব যাচাই করুন', 'দরকারে দেখুন'], start: 'প্রথম পরিকল্পনা দিয়ে শুরু করুন',
  },
  missing: { title: 'এখানে কোনো পাতা নেই', text: 'ঠিকানাটি পুরোনো বা ভুল হতে পারে।', home: 'প্রথম পাতায় যান', docs: 'সহায়িকায় খুঁজুন' },
  footer: { line: 'নমুনা ভবনের উপর পরিকল্পনার জন্য আনুমানিক হিসাব। আসল স্থাপনের আগে সাইট জরিপ দরকার।', pages: 'RoofRay', learn: 'জানুন', project: 'প্রকল্প', source: 'সোর্স কোড', licence: 'MIT লাইসেন্স, ২০২৬' },
};

export const siteCopy: Record<Language, SiteCopy> = { en, bn };
