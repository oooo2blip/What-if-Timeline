const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const dbPath = path.join(__dirname, 'timeline.db');
let db = null;

async function initDatabase() {
  const SQL = await initSqlJs();
  
  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath);
    db = new SQL.Database(fileBuffer);
    console.log('数据库从文件加载成功');
  } else {
    db = new SQL.Database();
    console.log('创建新数据库');
    createTables();
    initSampleData();
    saveDatabase();
  }
}

function createTables() {
  db.run(`CREATE TABLE IF NOT EXISTS nodes (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    content TEXT,
    date TEXT NOT NULL,
    is_key_node INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS branches (
    id TEXT PRIMARY KEY,
    node_id TEXT NOT NULL,
    parent_branch_id TEXT,
    title TEXT NOT NULL,
    content TEXT,
    satisfaction INTEGER,
    regret INTEGER,
    difficulty INTEGER,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (node_id) REFERENCES nodes (id),
    FOREIGN KEY (parent_branch_id) REFERENCES branches (id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS tags (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    color TEXT DEFAULT '#3B82F6'
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS node_tags (
    node_id TEXT NOT NULL,
    tag_id TEXT NOT NULL,
    PRIMARY KEY (node_id, tag_id),
    FOREIGN KEY (node_id) REFERENCES nodes (id),
    FOREIGN KEY (tag_id) REFERENCES tags (id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS branch_tags (
    branch_id TEXT NOT NULL,
    tag_id TEXT NOT NULL,
    PRIMARY KEY (branch_id, tag_id),
    FOREIGN KEY (branch_id) REFERENCES branches (id),
    FOREIGN KEY (tag_id) REFERENCES tags (id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS paths (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS path_branches (
    id TEXT PRIMARY KEY,
    path_id TEXT NOT NULL,
    branch_id TEXT NOT NULL,
    order_index INTEGER NOT NULL,
    FOREIGN KEY (path_id) REFERENCES paths (id),
    FOREIGN KEY (branch_id) REFERENCES branches (id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS relations (
    id TEXT PRIMARY KEY,
    source_id TEXT NOT NULL,
    target_id TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'compare',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (source_id) REFERENCES nodes (id),
    FOREIGN KEY (target_id) REFERENCES nodes (id),
    UNIQUE (source_id, target_id, type)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS snapshots (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    data TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`);

  const branchesTable = db.exec("PRAGMA table_info(branches)");
  const hasOrderIndex = branchesTable.length > 0 && 
    branchesTable[0].values.some(col => col[1] === 'order_index');
  if (!hasOrderIndex) {
    db.run(`ALTER TABLE branches ADD COLUMN order_index INTEGER DEFAULT 0`);
  }

  const nodesTable = db.exec("PRAGMA table_info(nodes)");
  const hasPositionX = nodesTable.length > 0 && 
    nodesTable[0].values.some(col => col[1] === 'position_x');
  if (!hasPositionX) {
    db.run(`ALTER TABLE nodes ADD COLUMN position_x REAL DEFAULT 0`);
    db.run(`ALTER TABLE nodes ADD COLUMN position_y REAL DEFAULT 0`);
  }

  const hasColor = nodesTable.length > 0 && 
    nodesTable[0].values.some(col => col[1] === 'color');
  if (!hasColor) {
    db.run(`ALTER TABLE nodes ADD COLUMN color TEXT DEFAULT '#3B82F6'`);
    db.run(`ALTER TABLE nodes ADD COLUMN size INTEGER DEFAULT 1`);
  }

  const hasCollapsed = branchesTable.length > 0 && 
    branchesTable[0].values.some(col => col[1] === 'is_collapsed');
  if (!hasCollapsed) {
    db.run(`ALTER TABLE branches ADD COLUMN is_collapsed INTEGER DEFAULT 0`);
  }

  db.run(`CREATE TABLE IF NOT EXISTS groups (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    color TEXT DEFAULT '#8B5CF6',
    is_collapsed INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS group_nodes (
    id TEXT PRIMARY KEY,
    group_id TEXT NOT NULL,
    node_id TEXT NOT NULL,
    order_index INTEGER DEFAULT 0,
    FOREIGN KEY (group_id) REFERENCES groups (id),
    FOREIGN KEY (node_id) REFERENCES nodes (id),
    UNIQUE (group_id, node_id)
  )`);
}

function getTimestamp() {
  return new Date().toISOString();
}

function initSampleData() {
  const sampleTags = [
    { id: uuidv4(), name: '重要', color: '#EF4444' },
    { id: uuidv4(), name: '工作', color: '#3B82F6' },
    { id: uuidv4(), name: '个人', color: '#10B981' },
    { id: uuidv4(), name: '决策', color: '#F59E0B' }
  ];

  for (const tag of sampleTags) {
    db.run('INSERT INTO tags (id, name, color) VALUES (?, ?, ?)', [tag.id, tag.name, tag.color]);
  }

  const node1 = {
    id: uuidv4(),
    title: '大学专业选择',
    content: '2016年高考结束，面临选择大学专业的关键决策。当时在计算机科学和金融专业之间犹豫不定。',
    date: '2016-06-10',
    created_at: getTimestamp(),
    updated_at: getTimestamp()
  };

  const node2 = {
    id: uuidv4(),
    title: '第一份工作',
    content: '2020年大学毕业，收到了多家公司的offer。在创业公司和大型互联网公司之间做出选择。',
    date: '2020-07-01',
    created_at: getTimestamp(),
    updated_at: getTimestamp()
  };

  db.run(
    'INSERT INTO nodes (id, title, content, date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    [node1.id, node1.title, node1.content, node1.date, node1.created_at, node1.updated_at]
  );

  db.run(
    'INSERT INTO nodes (id, title, content, date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    [node2.id, node2.title, node2.content, node2.date, node2.created_at, node2.updated_at]
  );

  db.run('INSERT INTO node_tags (node_id, tag_id) VALUES (?, ?)', [node1.id, sampleTags[2].id]);
  db.run('INSERT INTO node_tags (node_id, tag_id) VALUES (?, ?)', [node1.id, sampleTags[3].id]);
  db.run('INSERT INTO node_tags (node_id, tag_id) VALUES (?, ?)', [node2.id, sampleTags[1].id]);
  db.run('INSERT INTO node_tags (node_id, tag_id) VALUES (?, ?)', [node2.id, sampleTags[3].id]);

  const branch1_1 = {
    id: uuidv4(),
    node_id: node1.id,
    parent_branch_id: null,
    title: '如果当时选择金融专业',
    content: '如果当初选择了金融专业，现在可能在投行或券商工作。工作压力大但薪资可能更高，社交圈也会完全不同。可能需要经常加班，出差频繁。',
    created_at: getTimestamp(),
    updated_at: getTimestamp()
  };

  const branch1_2 = {
    id: uuidv4(),
    node_id: node1.id,
    parent_branch_id: null,
    title: '如果当时选择医学专业',
    content: '如果当初听从父母建议选择医学，现在可能还在规培阶段。虽然稳定但学习周期很长，需要极大的耐心和责任心。',
    created_at: getTimestamp(),
    updated_at: getTimestamp()
  };

  const branch1_1_1 = {
    id: uuidv4(),
    node_id: node1.id,
    parent_branch_id: branch1_1.id,
    title: '如果在金融领域选择量化方向',
    content: '如果在金融领域选择量化分析方向，可能需要更多的编程和数学能力。工作内容会更接近数据科学，可以使用Python、R等工具进行策略开发。',
    created_at: getTimestamp(),
    updated_at: getTimestamp()
  };

  const branch2_1 = {
    id: uuidv4(),
    node_id: node2.id,
    parent_branch_id: null,
    title: '如果选择了创业公司',
    content: '如果当初选择了创业公司，可能会经历更快的成长，但也面临更大的风险。可能需要承担更多角色，接触产品、运营等多个领域。',
    created_at: getTimestamp(),
    updated_at: getTimestamp()
  };

  db.run(
    'INSERT INTO branches (id, node_id, parent_branch_id, title, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [branch1_1.id, branch1_1.node_id, branch1_1.parent_branch_id, branch1_1.title, branch1_1.content, branch1_1.created_at, branch1_1.updated_at]
  );

  db.run(
    'INSERT INTO branches (id, node_id, parent_branch_id, title, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [branch1_2.id, branch1_2.node_id, branch1_2.parent_branch_id, branch1_2.title, branch1_2.content, branch1_2.created_at, branch1_2.updated_at]
  );

  db.run(
    'INSERT INTO branches (id, node_id, parent_branch_id, title, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [branch1_1_1.id, branch1_1_1.node_id, branch1_1_1.parent_branch_id, branch1_1_1.title, branch1_1_1.content, branch1_1_1.created_at, branch1_1_1.updated_at]
  );

  db.run(
    'INSERT INTO branches (id, node_id, parent_branch_id, title, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [branch2_1.id, branch2_1.node_id, branch2_1.parent_branch_id, branch2_1.title, branch2_1.content, branch2_1.created_at, branch2_1.updated_at]
  );

  db.run('INSERT INTO branch_tags (branch_id, tag_id) VALUES (?, ?)', [branch1_1.id, sampleTags[3].id]);
  db.run('INSERT INTO branch_tags (branch_id, tag_id) VALUES (?, ?)', [branch1_2.id, sampleTags[3].id]);
  db.run('INSERT INTO branch_tags (branch_id, tag_id) VALUES (?, ?)', [branch1_1_1.id, sampleTags[1].id]);
  db.run('INSERT INTO branch_tags (branch_id, tag_id) VALUES (?, ?)', [branch2_1.id, sampleTags[3].id]);

  console.log('示例数据初始化完成');
}

function saveDatabase() {
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(dbPath, buffer);
}

function getTagsForEntity(entityId, tagTable, entityIdColumn) {
  const query = `
    SELECT t.id, t.name, t.color 
    FROM tags t 
    JOIN ${tagTable} nt ON t.id = nt.tag_id 
    WHERE nt.${entityIdColumn} = ?
  `;
  const result = db.exec(query, [entityId]);
  if (result.length === 0) return [];
  
  const columns = result[0].columns;
  return result[0].values.map(row => {
    const obj = {};
    columns.forEach((col, i) => {
      obj[col] = row[i];
    });
    return obj;
  });
}

function getBranchesWithTags(nodeId, parentBranchId = null) {
  let query = 'SELECT * FROM branches WHERE node_id = ? AND parent_branch_id IS ? ORDER BY order_index, created_at';
  const result = db.exec(query, [nodeId, parentBranchId]);
  
  if (result.length === 0) return [];
  
  const columns = result[0].columns;
  const branches = result[0].values.map(row => {
    const obj = {};
    columns.forEach((col, i) => {
      obj[col] = row[i];
    });
    return obj;
  });

  for (const branch of branches) {
    branch.tags = getTagsForEntity(branch.id, 'branch_tags', 'branch_id');
    branch.children = getBranchesWithTags(nodeId, branch.id);
  }

  return branches;
}

const database = {
  init: initDatabase,
  save: saveDatabase,
  
  prepare: function(query) {
    const self = this;
    return {
      all: function(...params) {
        return self.executeQuery(query, params, 'all');
      },
      get: function(...params) {
        return self.executeQuery(query, params, 'get');
      },
      run: function(...params) {
        return self.executeQuery(query, params, 'run');
      }
    };
  },

  executeQuery: function(query, params, mode) {
    query = query.trim();
    
    if (query.toUpperCase().startsWith('SELECT')) {
      return this.handleSelect(query, params, mode);
    } else if (query.toUpperCase().startsWith('INSERT') || 
               query.toUpperCase().startsWith('UPDATE') || 
               query.toUpperCase().startsWith('DELETE')) {
      return this.handleWrite(query, params);
    }
    
    return [];
  },

  handleSelect: function(query, params, mode) {
    try {
      const result = db.exec(query, params);
      
      if (result.length === 0) {
        return mode === 'get' ? undefined : [];
      }
      
      const columns = result[0].columns;
      const rows = result[0].values.map(row => {
        const obj = {};
        columns.forEach((col, i) => {
          obj[col] = row[i];
        });
        return obj;
      });
      
      if (mode === 'get') {
        return rows[0];
      }
      
      return rows;
    } catch (err) {
      console.error('查询错误:', err);
      return mode === 'get' ? undefined : [];
    }
  },

  handleWrite: function(query, params) {
    try {
      db.run(query, params);
      saveDatabase();
      return { changes: 1 };
    } catch (err) {
      console.error('写入错误:', err);
      return { changes: 0 };
    }
  },

  getTagsForEntity,
  getBranchesWithTags,
  
  getDatabaseInstance: function() {
    return db;
  }
};

module.exports = database;
