// Each gallery has its own captions. Each workflow pairs a short step label with the action it explains.
const studies = [
  {
    slug: 'hospital-management', label: 'Hospital Management System',
    intro: 'How can reception and clinical teams follow the same patient through a visit without creating a second record?',
    media: 'Original UML diagrams',
    pictures: [
      ['seq-pat.png','Patient registration','Reception searches for a match before assigning a new patient identity.'],
      ['act-apt.png','Appointments','The scheduling flow checks capacity again before confirming a slot.'],
      ['act-con.png','Consultation','A clinician reviews the patient history, records findings and closes the encounter.']
    ],
    flows: [
      ['Register a patient', [
        ['Search','Reception looks for a patient using the details provided at check-in.'],
        ['Review matches','A staff member compares possible matches before deciding whether the patient is new.'],
        ['Choose a record','A confirmed match reuses the existing patient ID. A new registration goes through an identifier and duplicate check.'],
        ['Record the decision','The design logs the identity decision so staff can trace how the patient record was selected.']
      ]],
      ['Check in', [
        ['Identify','Reception verifies the patient and checks for a scheduled appointment.'],
        ['Confirm arrival','For a scheduled visit, staff validate the appointment. A walk-in follows a separate registration path.'],
        ['Join the queue','Both routes lead to a check-in and a queue entry for the right service.'],
        ['Hand off','The team calls the patient and hands the visit over to the next service.']
      ]],
      ['Consultation', [
        ['Open the visit','The clinician opens the encounter and reviews the patient’s history.'],
        ['Record findings','The clinician documents the assessment and diagnosis in the same encounter.'],
        ['Plan treatment','Lab requests and prescriptions are linked to that visit when needed.'],
        ['Complete','The clinician reviews the notes and completes the encounter when the record is ready.']
      ]]
    ],
    takeaway:'A returning patient may have many visits. Keeping the patient ID separate from the visit ID lets the team follow a history without mixing the notes from different encounters.'
  },
  {
    slug:'library', label:'Library Management System',
    intro:'Borrowing a book changes its availability. Returning it should preserve the reader’s borrowing history.',
    media:'Template previews with sample loans',
    pictures:[
      ['loan.svg','Loan processing','The librarian selects a member and a title. The form suggests a due date seven days later.'],
      ['return.svg','Returns','The active loan list shows who borrowed each book and when it is due.']
    ],
    flows:[
      ['Borrow a book',[
        ['Choose a reader','Staff select the library member and an available book.'],
        ['Check the limit','The application counts active loans. Three active loans prevent another checkout.'],
        ['Set the due date','The form suggests a return date one week after the loan date.'],
        ['Issue the book','The system saves the loan against the member and book, and updates availability.']
      ]],
      ['Return a book',[
        ['Find the loan','The librarian finds the active loan using the member and book details.'],
        ['Record the return','The service sets the return date and changes the loan status.'],
        ['Update the catalog','The book becomes available again. The closed loan stays in the member’s history.']
      ]]
    ],
    takeaway:'The three-book limit counts open loans. A reader can return one of three books and borrow another without losing the earlier loan record.'
  },
  {
    slug:'dragon-shoe', label:'Dragon Shoe Management',
    intro:'One shoe design can be in stock in size 41 and sold out in size 42. The catalog needs to show that difference.',
    media:'Template previews with sample products and sales',
    pictures:[
      ['product.svg','Product details','Customers choose a size and quantity from the available stock.'],
      ['report.svg','Monthly report','The accountant can review order quantities and total sales for the selected month.']
    ],
    flows:[
      ['Place an order',[
        ['Find a shoe','A customer opens a product to see its description, brand and available variants.'],
        ['Choose a size','Each size has its own price and stock quantity. The customer selects a specific variant.'],
        ['Add to cart','The cart keeps the selected variant and the number of pairs together.'],
        ['Review the order','Staff can see which items and quantities belong to the customer’s order.']
      ]],
      ['Manage stock',[
        ['Create a product','Staff add the shared product name, description, brand and photo once.'],
        ['Add variants','Each size gets its own price and quantity.'],
        ['Review inventory','Staff can check a particular size without confusing its availability with the entire product.']
      ]],
      ['Review sales',[
        ['Select a month','The accountant chooses a month for the report.'],
        ['Inspect orders','Rows show the order ID, date, number of products and total amount.'],
        ['Compare totals','The report separates the number of orders from the number of pairs sold and the total income.']
      ]]
    ],
    takeaway:'Four orders can contain seven pairs of shoes. The report keeps those totals separate, and each order line points to the size the customer chose.'
  },
  {
    slug:'voting-dapp',label:'Voting DApp',
    intro:'A voter needs to know whether a poll is open and whether the network has confirmed their vote.',
    media:'Interface previews with sample candidates',
    pictures:[
      ['wallet.svg','Wallet connection','The initial screen shows the disconnected wallet and voting state.'],
      ['results.svg','Election results','An example of the candidate list and final vote counts after a poll closes.']
    ],
    flows:[
      ['Cast a vote',[
        ['Connect','MetaMask supplies the selected account. The app checks that it is connected to Sepolia.'],
        ['Read the poll','Ethers.js reads the voting stage and candidate list from the contract.'],
        ['Confirm','The voter selects a candidate and reviews the transaction in their wallet.'],
        ['Wait for the receipt','The app waits for the transaction receipt before reporting that the vote succeeded.']
      ]],
      ['View results',[
        ['Check the stage','The app reads the current voting state again when someone requests results.'],
        ['Wait for closing','If the state is not Ended, the screen explains that voting must finish first.'],
        ['Read vote counts','Once the poll closes, the app reads each candidate’s count and displays the results.']
      ]]
    ],
    takeaway:'Approving a transaction and getting a receipt are separate events. The interface keeps the vote in a submitting state until the network confirms it.'
  },
  {
    slug:'email-automation',label:'Email Workflow Automation',
    intro:'How do you download a batch of attachments without overwriting two files that happen to share a name?',
    media:'Filename example and sample output',
    pictures:[
      ['rename.svg','Filename handling','The script checks each proposed path and adds a number when a name is already taken.'],
      ['archive.svg','Example archive','Two example messages contain attachments called report.pdf. Both files survive the download.']
    ],
    flows:[
      ['Collect attachments',[
        ['Search Gmail','The script narrows the mailbox by sender and date before it processes any files.'],
        ['Inspect messages','For each message it records the subject, sender, time and attachment names.'],
        ['Choose a path','The filename helper removes unsupported characters and tries numbered alternatives for duplicate names.'],
        ['Save files','The script downloads each attachment and records whether that file succeeded or failed.']
      ]],
      ['Build the report',[
        ['Count results','Successful downloads and processing errors are counted separately.'],
        ['Write a summary','The text report lists the messages, attachment outcomes and errors for review.'],
        ['Bundle the files','If files were downloaded, the ZIP contains the summary and the files that actually exist on disk.']
      ]]
    ],
    takeaway:'A second report.pdf becomes report_1.pdf. The report also records failures, so a missing attachment can be investigated without searching the inbox again.'
  },
  {
    slug:'shine-survivor',label:'Shine Survivor',
    intro:'Move across a changing map, collect experience and choose upgrades while enemy waves keep coming.',
    media:'Gameplay diagrams based on the Unity scripts',
    pictures:[
      ['pickup.svg','Experience pickup','Collecting a gem passes its experience value to the player.'],
      ['level.svg','Level progression','The player keeps experience earned above the threshold.'],
      ['terrain.svg','Terrain generation','The controller selects and places a new terrain chunk where the map needs one.']
    ],
    flows:[
      ['Level up',[
        ['Collect a gem','A pickup passes its experience value to the player’s stats.'],
        ['Check XP','The player adds the experience, checks the threshold and refreshes the experience bar.'],
        ['Gain a level','When the threshold is reached, the player gains a level and keeps the remaining experience.'],
        ['Choose an upgrade','The upgrade menu connects the player’s choice to the weapons and passive items in the inventory.']
      ]],
      ['Extend the map',[
        ['Track movement','The map controller checks the terrain next to the player’s current chunk.'],
        ['Find a gap','A physics check identifies the direction where the map needs another piece.'],
        ['Place terrain','The controller selects a random terrain prefab, places it in the gap and tracks it.'],
        ['Manage distance','The game disables chunks beyond the active distance and brings them back when the player returns.']
      ]]
    ],
    takeaway:'I used ScriptableObjects to separate weapon settings from attack behavior. That let me adjust how a weapon works without rewriting the logic for every upgrade.'
  },
  {
    slug:'blockid-campus',label:'BlockID Campus',
    intro:'A campus app where one wallet opens the right dashboard for a student, teacher or administrator.',
    media:'Screenshots from the local Hardhat demo',
    pictures:[
      ['campus-student.jpg','Student dashboard','John can see his two valid certificates, attendance, upcoming events and current library loan.'],
      ['campus-teacher.jpg','Teacher dashboard','Alice can open any of her three classes, record attendance or issue a certificate.'],
      ['campus-admin.jpg','Admin dashboard','The administrator can check enrollment, attendance sessions, library loans and event registrations across campus.'],
      ['campus-courses.jpg','Class management','The administrator assigns teachers and manages student enrollment across three courses.'],
      ['campus-classes.jpg','Teaching assignments','Alice can search the three courses assigned to her teacher account.'],
      ['campus-attendance.jpg','Teacher attendance','Alice selects CSC445 to review two attendance sessions or create another one.'],
      ['campus-records.jpg','Student attendance','John attended three sessions across two classes. He was on time twice and late once.'],
      ['campus-library.jpg','Student library','The library shows six available copies across four titles. John has one active loan.'],
      ['campus-events.jpg','Event management','The administrator can review four active events and see how many students registered for each one.'],
      ['campus-certificates.jpg','Student certificates','John can open his Blockchain Fundamentals and Smart Contract Development certificates.'],
      ['campus-verification.jpg','Public verification','The public lookup confirms that CERT001 is a valid Blockchain Fundamentals certificate for John Doe.'],
      ['campus-login.jpg','Wallet sign-in','BlockID checks the connected wallet to decide which dashboard to open.']
    ],
    flows:[
      ['Sign in',[
        ['Connect a wallet','The user connects MetaMask to the React interface.','campus-login.jpg'],
        ['Check the network','The app checks the wallet network before it reads the campus contracts.'],
        ['Look up the role','Ethers.js reads the identity associated with the wallet. Unregistered wallets get an explanation.'],
        ['Open the dashboard','The portal directs registered users to the student, teacher or administrator view.','campus-admin.jpg']
      ]],
      ['Attendance',[
        ['Choose a class','The teacher chooses one of their assigned classes.','campus-classes.jpg'],
        ['Record attendance','The teacher opens a session and marks each student present, late or absent.','campus-attendance.jpg'],
        ['Review history','The student can check attendance by class and review individual sessions.','campus-records.jpg']
      ]],
      ['Verify a certificate',[
        ['Enter an ID','A student can share a certificate ID. Anyone can enter it on the public verification page.','campus-certificates.jpg'],
        ['Find the certificate','The service queries the contract. An empty certificate ID means no matching record was found.'],
        ['Match the student','If the certificate exists, the service uses the student ID to look up the corresponding student record.'],
        ['Show the result','The verification view presents the result without asking the visitor to sign a transaction.','campus-verification.jpg']
      ]]
    ],
    takeaway:'The public certificate lookup and the staff dashboard need different access rules. A visitor can check a certificate without gaining permission to issue one.'
  },
  {
    slug:'taskflow',label:'TaskFlow',
    intro:'I wanted one place to answer two questions before class. What is due next, and where did I put my notes?',
    media:'React interface previews with sample coursework',
    pictures:[
      ['planner.svg','Dashboard','The dashboard brings open tasks, progress and upcoming deadlines together.'],
      ['calendar.svg','Calendar','The calendar places assignments on their start dates and deadlines.'],
      ['notebook.svg','Notes library','Subjects, tags and search make it easier to find a note before class.']
    ],
    flows:[
      ['Plan an assignment',[
        ['Create a task','I add a title, a description and the dates I plan to start and finish.'],
        ['Check the calendar','The calendar shows where the assignment falls alongside my other deadlines.'],
        ['Track progress','I move the task from Pending to In Progress when I start working.'],
        ['Finish','Marking the task Done updates the dashboard and removes it from upcoming deadlines.']
      ]],
      ['Organize notes',[
        ['Create a subject','I give a subject a name and a color to group related notes.'],
        ['Write a note','I can format study notes, assign a subject and add tags.'],
        ['Find it again','I search the title or note content and narrow the results by subject.'],
        ['Reorganize','Deleting an old subject unassigns its notes so I can still find them later.']
      ]],
      ['Save work',[
        ['Choose a workspace','Guests can start immediately. Signing in opens a separate personal workspace.'],
        ['Save','Guest changes stay in the current browser. Signed-in changes are saved against the account.'],
        ['Return','The app loads the active workspace on each visit. Guest items stay on the original browser when someone signs in.']
      ]]
    ],
    takeaway:'A deadline and a note behave differently. Completing a task removes it from the upcoming list, while removing a subject keeps the underlying notes available.'
  }
]
