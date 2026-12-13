# Patient Financial Report Generator

App function:  create an app that will create a verification of benefits form to present insurance details for a new chiropractic patient in our clinic based on information entered by staff.  

Fields for staff to fill out
Patient name / date
Patient insurance benefit details (that the office staff will enter based on our verification)
Individual deductible (total and remaining)
Family deductible (total and remaining)
Co-insurance (patient portion)
Copay
Individual Out of pocket max (total and remaining)
Family Out of pocket max (total and remaining)
Limitations 
Visits
Max dollar coverage per day or year
Additional comments box 
Disclosures - Choose from disclosure options entered in the admin section

Back end admin functions: 
Ability for admin to enter procedures along with baseline cost (cost without insurance)
Ability for admin to enter insurance companies
Set up fee schedule for each insurance company that includes:
Choose covered or not covered for each procedure
Enter fee amount for each covered service (non covered will default to baseline cost)
Ability to Add / edit disclosures to be added to the verification form 

Output: 

 Benefits info form 
Output should be a well organized form showing 
patients insurance benefits (company, deductible, co-insurance, copay and limitations).  
Brief definition for the insurance terms that apply - 
Covered services, non covered services based on insurance company fee schedule. 
Disclosures

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/1572ddd8-e505-4a55-93b2-9cb1d5860a6e).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
