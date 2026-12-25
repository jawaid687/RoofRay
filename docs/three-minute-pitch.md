# RoofRay — Three-Minute Competition Pitch Script

**Competition:** International AI Builders Congress 2026  
**Track:** Idea to Unicorn — Team Project  
**Domain:** ClimateSphere AI  
**Timing Limit:** Exactly 3:00 Minutes (180 Seconds)  

---

## Pitch Timeline Breakdown

```
  0:00 ─── 0:30    Problem & Industry Friction
  0:30 ─── 1:00    RoofRay Solution
  1:00 ─── 2:00    Live Product Demonstration
  2:00 ─── 2:30    Calculations First, AI Explains
  2:30 ─── 3:00    Impact, Business Model, Call to Action
```

---

## Before You Go On Stage

- Open `/app` in a private window with internet access, so the NASA POWER weather data can load.
- Choose **Dhaka** in the location list, then open **Help** (the question mark) and click **Run Demo**.
- The demo figures below are for exactly that path, with the default sample building (Apex Lofts & Residences). Another city, building or setting gives different figures.
- The AI advisor answers only if the server has a Gemini API key.

---

## Word-for-Word Pitch Script

### [0:00 – 0:30] Problem: The Silent Killer of Urban Solar
"Honorable judges and fellow innovators. Across global cities and rapidly industrializing hubs like Dhaka, millions of square meters of rooftop real estate remain untapped. Property owners want clean solar power to beat skyrocketing electricity bills. 

Yet today, rooftop solar planning is plagued by manual friction. Conducting a preliminary site survey takes two weeks, costs over a thousand dollars, and frequently fails because of **urban shading**. When a neighboring high-rise or rooftop water tank casts an unmodeled shadow, the internal physics of solar strings cause power generation to plummet by 30% to 50%. Solar installers lose deals, and property owners lose money."

---

### [0:30 – 1:00] Solution: Introducing RoofRay
"Meet **RoofRay**: a 3D solar planning and simulation tool for rooftops, with an optional AI advisor.

RoofRay gives a first planning estimate in your browser in minutes. It shows sample rooftops as interactive 3D models, traces sun rays across a 0.8-meter grid to find shading, moves the sun and shadows using NOAA solar position equations, and places panels in sunny spots while keeping a 0.8-meter edge setback and clearance around rooftop equipment. Today it works with eight sample buildings."

---

### [1:00 – 2:00] Product Demonstration
*(Presenter has chosen Dhaka, opens Help and clicks **Run Demo**)*

"Let’s see it live.

1. **Location:** We have chosen Dhaka. Money is shown in Bangladeshi Taka, and the sun path follows Dhaka’s latitude.
2. **Shadows:** As the sun moves through the day, shadows from neighbouring buildings and rooftop equipment sweep across the roof.
3. **Annual analysis:** RoofRay divides the roof into 396 cells and checks all twelve months, rating each open cell as excellent, good or poor.
4. **Panel layout:** To meet this sample building’s assumed use of 950 kilowatt-hours a month, it places 26 panels of 400 watts, 10.4 kilowatts in total.
5. **Economics:** The estimate is about 11,800 kilowatt-hours a year. At an assumed tariff of ৳10.50 per kilowatt-hour and our assumed installation cost, simple payback is about 7.5 years. If the tariff is missing, RoofRay shows no payback figure rather than inventing one."

---

### [2:00 – 2:30] Calculations First, AI Explains
"Where does AI come in? The solar and money figures do not come from a language model. Our own engine calculates them.

An optional advisor, using **Google Gemini** on our server, explains those results. It draws on a small reference library with SREDA guidelines, BPDB tariffs and NREL material, and shows which sources it used."

---

### [2:30 – 3:00] Impact & Business Model
"RoofRay aims to give building owners and solar installers a first estimate before they pay for a full survey. We plan to earn through software subscriptions for installers and qualified leads.

In Bangladesh, rooftop solar can supply buildings during daylight and reduce the fossil-fuel electricity they draw from the grid.

RoofRay is a working prototype in English and Bangla. Its figures are preliminary estimates, and a real installation still needs an engineer’s site survey.

Every rooftop has clean energy potential. RoofRay helps you see it. Thank you."
