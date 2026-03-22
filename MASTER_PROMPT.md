--------------------------------

PROJECT OVERVIEW

Build a web application that helps users generate a personalized meal plan and automatically create a grocery shopping list with links to products in grocery delivery stores.

The application will be implemented as a simple landing page with a structured workflow.

The system will:

1. Collect nutrition parameters from the user
2. Generate a meal plan using an AI model
3. Show the meal plan to the user for confirmation
4. If the user confirms the plan, aggregate ingredients
5. Search grocery delivery websites for those ingredients
6. Generate a shopping table with prices and links
7. Export the result as a downloadable PDF

--------------------------------

USER INTERFACE

The application is a landing page with a form.

The form must contain:

Calories per day (kcal)
Protein per day (grams)
Fat per day (grams)
Carbohydrates per day (grams)

Number of days for the meal plan

Maximum cooking time per meal (minutes)

Food preferences (free text field)

Allergies checkbox

If allergies checkbox is selected, display a text field where the user can describe allergies.

Below the form there is a button:

Generate Meal Plan

--------------------------------

MEAL PLAN GENERATION

When the user clicks "Generate Meal Plan":

The backend sends a request to an AI model via the OpenRouter API.

The AI must generate a structured meal plan.

Requirements:

• 3 main meals per day (breakfast, lunch, dinner)
• small snacks between meals
• include simple food options (fruit, protein bars, yogurt etc.)

Each meal must contain:

meal name
ingredients
ingredient weight in grams

nutrition values:

calories
protein
fat
carbohydrates

The meal plan must approximately match the requested daily macros.

--------------------------------

DISPLAYING THE PLAN

The generated meal plan should be displayed to the user as a clean structured table.

After the plan is displayed, the user has two options:

Confirm Meal Plan

or

Reject Plan

If the user rejects the plan, a text field appears where the user can write what should be changed.

The system sends this feedback back to the AI and regenerates the meal plan.

--------------------------------

PLAN CONFIRMATION

If the user confirms the meal plan:

The backend extracts all ingredients from the plan.

The system aggregates ingredients across all meals and days.

Example:

Chicken breast — 800g
Rice — 350g
Bananas — 4

--------------------------------

GROCERY SEARCH

After ingredient aggregation, the system searches grocery delivery websites.

Use web automation via Playwright.

Target stores initially:

Pyaterochka
Yandex Lavka

For each ingredient:

Search the store website

Extract:

product name
price
product URL

--------------------------------

FINAL SHOPPING TABLE

The system generates a table containing:

Product name
Required quantity
Store
Price
Clickable link

--------------------------------

PDF EXPORT

Generate a downloadable PDF containing the shopping table.

The links inside the PDF must remain clickable.

--------------------------------

DATABASE

Use SQLite.

Store:

user input parameters

generated meal plans

plan confirmation state

aggregated ingredient list

product links and prices

Each user interaction must have a unique session ID.

--------------------------------

TECH STACK

Frontend

Next.js
React
TailwindCSS

Backend

Node.js
Express

AI

OpenRouter API

Web scraping

Playwright

PDF generation

pdfkit

Database

SQLite

--------------------------------

PROJECT STRUCTURE

The project should include:

frontend

landing page
form
meal plan display
confirmation step
shopping table
PDF download

backend

AI meal plan generation
ingredient aggregation
store scraping
PDF generation

database

SQLite storage for sessions and results

--------------------------------

DEVELOPMENT STRATEGY

Build the project step-by-step in the following order:

1. Initialize the project
2. Create frontend landing page
3. Implement form inputs
4. Implement AI meal plan generation
5. Display meal plan
6. Implement confirmation / rejection workflow
7. Extract ingredient list
8. Implement store scraping with Playwright
9. Build shopping table
10. Implement PDF generation

Do not skip steps.

Explain decisions briefly while generating the code.

--------------------------------

IMPORTANT RULES

Prefer simple solutions.

Avoid unnecessary frameworks.

Focus on making the MVP functional.

--------------------------------

END OF SPECIFICATION

cтруктура:

Общая структура проекта
meal-planner-app/

frontend/
   app/
       page.tsx
       layout.tsx

   components/
       MealForm.tsx
       MealPlanTable.tsx
       ConfirmButtons.tsx
       ShoppingTable.tsx
       LoadingSpinner.tsx

   lib/
       api.ts

backend/
   server.ts

   routes/
       generateMealPlan.ts
       regenerateMealPlan.ts
       confirmMealPlan.ts
       searchProducts.ts
       downloadPdf.ts

   services/
       ai/
           mealPlanner.ts
           regeneratePlan.ts

       ingredients/
           ingredientExtractor.ts
           ingredientAggregator.ts

       scraper/
           scraperManager.ts
           pyaterochkaScraper.ts
           lavkaScraper.ts

       pdf/
           pdfGenerator.ts

       sessions/
           sessionService.ts

   utils/
       nutritionCalculator.ts
       textCleaner.ts
       logger.ts

database/
   db.ts
   schema.sql

types/
   mealPlan.ts
   ingredients.ts
   product.ts
   session.ts

config/
   openrouter.ts
   scraperConfig.ts
   env.ts

scripts/
   initDb.ts

package.json
tsconfig.json
.env
README.md
