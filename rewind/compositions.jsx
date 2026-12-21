import React from 'react';
import {Composition,registerRoot,useCurrentFrame} from 'remotion';
import {Film,Poster} from './Film';
import {fps} from './model.mjs';
const Still=({model})=><Poster model={model} index={useCurrentFrame()}/>;
const base={fps,width:1080,height:1920,durationInFrames:1};
function Root(){return <>
  <Composition id="Rewind" component={Film} {...base} calculateMetadata={({props})=>({durationInFrames:props.model.duration})}/>
  <Composition id="Posters" component={Still} {...base} calculateMetadata={({props})=>({durationInFrames:props.model.slides.length})}/>
</>}
registerRoot(Root);
