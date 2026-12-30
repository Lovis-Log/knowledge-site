import { mathReadout } from "./interactive/scene-math-text";
import { SceneHost, type StudySceneProps } from "./interactive/scene-host";
import { KnapsackView } from "./interactive/knapsack-view";
import { ZoomImage } from "./zoom-image";
import { UiText } from "./ui-text";

function Still({ snapshot, scene, fallback }: StudySceneProps) {
  if (snapshot?.jobs && snapshot.comparison) return <KnapsackView jobs={snapshot.jobs} steps={snapshot.comparison} />;
  const display = ["least-squares", "basis-coordinates", "dot-projection"].includes(scene)
    ? mathReadout : (value: string) => value;
  return <div className="study-still">
    {snapshot && <strong>{display(snapshot.title)}</strong>}
    {fallback && !snapshot?.precedingImage && <ZoomImage src={fallback} alt={snapshot?.alt ?? snapshot?.takeaway ?? scene} />}
    {snapshot?.rows && <table><tbody>{snapshot.rows.map(([label,...values], i) =>
      <tr key={i}><th scope="row">{display(label)}</th>{values.map((value,k) => <td key={k}>{display(value)}</td>)}</tr>)}</tbody></table>}
    {snapshot && <div>{display(snapshot.takeaway)}</div>}
    {!snapshot && !fallback && <UiText zh="交互图示" en="Interactive figure" />}
  </div>;
}

export function StudyScene(props: StudySceneProps) {
  return <SceneHost {...props}><Still {...props} /></SceneHost>;
}
