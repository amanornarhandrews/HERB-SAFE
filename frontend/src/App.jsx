// import { Routes, Route } from 'react-router-dom';

import { useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Chat from './pages/Chat';


export default function App() {

  const [language, setLanguage] = useState('en');

  return (
    <Routes>
      <Route
        path="/"
        element={<Layout language={language} setLanguage={setLanguage} />}
      >

        <Route
          index
          element={<Home language={language} />}
        />

        <Route
          path="chat"
          element={<Chat language={language} />}
        />

      </Route>
    </Routes>
  );
}












{/*export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="chat" element={<Chat />} />
      </Route>
    </Routes>
  );
}
*/}




// export default function App() {

//   // const [language, setLanguage] = useState('en');

//   return (
//     <Routes>
//       {/* <Route
//         path="/"
//         element={
//           <Layout
//             language={language}
//             setLanguage={setLanguage}
//           />
//         }
//       > */}
//         <Route
//         path="/"
//         element={<Layout />}
//       >
        
//         <Route
//           index
//           // element={<Home language={language} />}
//           element={<Home />}
//         />

//         <Route
//           path="chat"
//           // element={<Chat language={language} />}
//           element={<Chat />}
//         />
//       </Route>
//     </Routes>
//   );
// }