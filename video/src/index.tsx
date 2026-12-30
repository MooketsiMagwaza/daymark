import React from 'react'
import {Composition, registerRoot} from 'remotion'
import {FPS, H, LENGTH, W} from './direction'
import {Film} from './Film'

registerRoot(() => <Composition id="Film" component={Film} durationInFrames={LENGTH} fps={FPS} width={W} height={H} defaultProps={{sound: false}} />)
