import { AthleteDirectory } from "./athlete-directory";
import { PwaRegistration } from "./pwa-registration";

export default function Home() {
  return (
    <>
      <PwaRegistration />
      <AthleteDirectory />
    </>
  );
}
