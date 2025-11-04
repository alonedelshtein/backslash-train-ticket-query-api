# Home Exercise - Backslash - Backend
# <img src="./image/2.png">
The goal is to load the provided JSON file describing a microservice system and expose a REST API that can query routes (paths) between nodes based on dynamic filters.

##

1. **Graph construction**
   - Parse the JSON file into an in-memory directed graph.
   - Maintain a `Map` of nodes (`name --> node`) and edges list (`from --> [to...]`) for efficient traversal.
   - Nodes schema: name, kind, language, path, publicExposed, vulnerabilities, metadata

2. **Path discovery**
   - Use depth-limited DFS traversal to get all possible routes between services.
   - Avoid cycles by tracking visited nodes.
   - Support configurable traversal depth and result limits for performance and safety.

3. **Filtering logic**
   Filters are implemented as composable predicates, allowing easy extension.  
   Current supported filters:
   - **Start in public service** – the first node has `publicExposed: true`.
   - **End in sink (RDS/SQS)** – the last node’s `kind` is `"rds"` or `"sqs"`.
   - **Has vulnerability** – at least one node on the path includes a `vulnerabilities` array.

4. **Generic API design**
   - Expose a single endpoint `/query` that receives a JSON body describing active filters and options.
   - The same endpoint can be extended with additional filters in the future without changing the core logic.

5. **Output structure**
   - The response includes all matching `paths` plus a `subgraph` (unique nodes and edges involved).
   - This format makes it straightforward for a client application to visualize the results.
