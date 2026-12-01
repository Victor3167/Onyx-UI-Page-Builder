import { OnyxBuilder } from './components/OnyxBuilder/OnyxBuilder';
import { StandaloneSitePreview } from './components/OnyxBuilder/StandaloneSitePreview';

function App() {
  const isStandalonePreview =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('preview') === 'true';

  if (isStandalonePreview) {
    return <StandaloneSitePreview />;
  }

  return (
    <OnyxBuilder
      onExport={(blocks) => {
        console.log('Exported blocks:', JSON.stringify(blocks, null, 2));
      }}
    />
  );
}

export default App;
