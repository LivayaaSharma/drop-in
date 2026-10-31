   import TutorQueuePage from "./features/queue-tutor/TutorQueuePage";

   export default function App() {
     return (
       <div className="min-h-screen bg-page p-8">
         <h1 className="font-display text-4xl text-ink">
          Drop-in
        </h1>
  
         <button className="mt-4 rounded-control bg-olive px-5 py-3 text-cream">
           Join line
         </button>

       <div className="mt-10">
        <TutorQueuePage />
        </div>
      </div>
     );
   }