import { OnyxBuilder } from './components/OnyxBuilder/OnyxBuilder';

function App() {
  return (
    <OnyxBuilder
      onExport={(blocks) => {
        console.log('Exported blocks:', JSON.stringify(blocks, null, 2));
      }}
    />
  );
}

export default App;
