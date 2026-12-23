// Makes recordings off the main thread, one at a time.
import { make } from './make.js';

onmessage = ({ data: { name, light } }) => {
  const made = make(name, light);
  postMessage({ name, ...made }, made.channels.map(channel => channel.buffer));
};
