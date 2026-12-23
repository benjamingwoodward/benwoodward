// Makes recordings off the main thread, one after the other, in the order they were asked for.
import { make } from './make.js';

onmessage = ({ data: name }) => {
  const made = make(name);
  postMessage({ name, ...made }, made.channels.map(channel => channel.buffer));
};
